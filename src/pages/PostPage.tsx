import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { CommentsSlot } from "@/components/CommentsSlot";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock } from "@/components/Icons";
import { ProseHtml } from "@/components/ProseHtml";
import {
  formatDate,
  getAdjacentPosts,
  getCategoryName,
  getPostBySlug,
  getSyncPostHtml,
  loadPostHtml,
} from "@/lib/content";
import { usePageMeta } from "@/lib/seo";
import { NotFoundPage } from "./NotFoundPage";

export function PostPage() {
  const { slug = "" } = useParams();
  const post = getPostBySlug(slug);
  const [activeHeading, setActiveHeading] = useState<string>("");
  const [bodyHtml, setBodyHtml] = useState<string | undefined>(() =>
    post ? getSyncPostHtml(post.slug) : undefined,
  );

  usePageMeta(
    post
      ? {
          title: post.title,
          description: post.description || post.excerpt,
          type: "article",
        }
      : { title: "文章未找到", noindex: true },
  );

  // Load split post HTML chunk on client-side SPA navigation
  useEffect(() => {
    if (!post) {
      setBodyHtml(undefined);
      return;
    }

    const syncHtml = getSyncPostHtml(post.slug);
    if (syncHtml !== undefined) {
      setBodyHtml(syncHtml);
      return;
    }

    let cancelled = false;
    setBodyHtml(undefined);
    loadPostHtml(post.slug).then((loadedHtml) => {
      if (!cancelled) {
        setBodyHtml(loadedHtml);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [post]);

  // Track active TOC heading on scroll (re-binds once bodyHtml is mounted)
  useEffect(() => {
    if (!post || post.toc.length === 0 || !bodyHtml) return;

    const headingIds = post.toc.map((h) => h.slug);
    const elements = headingIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const onScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48;
      if (atBottom) {
        setActiveHeading(elements[elements.length - 1].id);
        return;
      }

      let current = elements[0].id;
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= 130) {
          current = el.id;
        }
      }
      setActiveHeading(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [post, bodyHtml]);

  if (!post) {
    return <NotFoundPage />;
  }

  const { prev, next } = getAdjacentPosts(post.slug);
  const hasToc = post.toc.length >= 2;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
        >
          <ArrowLeft size={14} trigger="parent" />
          <span>返回文章列表</span>
        </Link>
      </div>

      <div
        className={`grid items-start gap-8 ${
          hasToc ? "lg:grid-cols-[minmax(0,1fr)_230px]" : "mx-auto max-w-3xl"
        }`}
      >
        <article className="min-w-0">
          <div className="surface-card overflow-hidden">
            {post.cover && (
              <div className="aspect-[21/9] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                <img
                  src={post.cover}
                  alt={post.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-9 lg:p-11">
              <header className="mb-8 border-b border-[var(--border)] pb-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                  {post.categories.map((cat) => (
                    <Link
                      key={cat}
                      to={`/blog?category=${encodeURIComponent(cat)}`}
                      className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-hover)] transition-colors hover:bg-[var(--accent-soft-strong)]"
                    >
                      {getCategoryName(cat)}
                    </Link>
                  ))}
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} />
                    {formatDate(post.date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} />
                    约 {post.readingMinutes} 分钟 · {post.wordCount.toLocaleString("zh-CN")} 字
                  </span>
                </div>

                <h1 className="font-display mt-3.5 text-2xl font-bold leading-snug text-[var(--fg)] sm:text-3xl">
                  {post.title}
                </h1>

                {post.description && (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--fg-secondary)]">
                    {post.description}
                  </p>
                )}

                {post.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <Link
                        key={tag}
                        to={`/blog?tag=${encodeURIComponent(tag)}`}
                        className="tag-pill"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                )}
              </header>

              {bodyHtml !== undefined ? (
                <ProseHtml html={bodyHtml} />
              ) : (
                <div className="space-y-3 py-8">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--bg-subtle)]" />
                  <div className="h-4 w-full animate-pulse rounded bg-[var(--bg-subtle)]" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--bg-subtle)]" />
                </div>
              )}
            </div>
          </div>

          {/* Prev / Next Navigation */}
          {(prev || next) && (
            <nav aria-label="上下篇文章" className="mt-6 grid gap-4 sm:grid-cols-2">
              {next ? (
                <Link
                  to={`/blog/${encodeURIComponent(next.slug)}`}
                  className="surface-card surface-card-interactive group p-5"
                >
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)]">
                    <ArrowLeft size={13} trigger="parent" />
                    较新一篇
                  </span>
                  <p className="mt-1.5 line-clamp-1 font-medium text-[var(--fg)] transition-colors group-hover:text-[var(--accent-hover)]">
                    {next.title}
                  </p>
                </Link>
              ) : (
                <div />
              )}

              {prev && (
                <Link
                  to={`/blog/${encodeURIComponent(prev.slug)}`}
                  className="surface-card surface-card-interactive group p-5 text-right"
                >
                  <span className="inline-flex items-center justify-end gap-1 text-xs text-[var(--fg-muted)]">
                    较早一篇
                    <ArrowRight size={13} trigger="parent" />
                  </span>
                  <p className="mt-1.5 line-clamp-1 font-medium text-[var(--fg)] transition-colors group-hover:text-[var(--accent-hover)]">
                    {prev.title}
                  </p>
                </Link>
              )}
            </nav>
          )}

          {/* Artalk Comments */}
          <CommentsSlot pageKey={`/blog/${post.slug}`} pageTitle={post.title} />
        </article>

        {/* Desktop Sticky TOC */}
        {hasToc && (
          <aside aria-label="文章目录" className="hidden lg:sticky lg:top-22 lg:block">
            <div className="surface-card p-5">
              <h2 className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                <BookOpen size={14} className="text-[var(--accent)]" />
                <span>目录</span>
              </h2>
              <ul className="space-y-1.5 text-xs">
                {post.toc.map((heading) => {
                  const isActive = activeHeading === heading.slug;
                  return (
                    <li key={heading.slug} className={heading.depth === 3 ? "pl-3" : ""}>
                      <a
                        href={`#${heading.slug}`}
                        className={`block rounded-lg px-2 py-1 leading-snug transition-colors ${
                          isActive
                            ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-hover)]"
                            : "text-[var(--fg-secondary)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {heading.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
