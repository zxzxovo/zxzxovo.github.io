import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  Folder,
  Tag,
} from "@/components/Icons";
import { categories, formatDate, getCategoryName, posts, tags } from "@/lib/content";
import { usePageMeta } from "@/lib/seo";

const PAGE_SIZE_OPTIONS = [
  { label: "5 篇/页", value: 5 },
  { label: "10 篇/页", value: 10 },
  { label: "20 篇/页", value: 20 },
  { label: "全部", value: 0 },
] as const;

export function BlogPage() {
  usePageMeta({
    title: "文章",
    description: "按时间轴浏览全部文章、分类与标签。",
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") ?? "";
  const activeTag = searchParams.get("tag") ?? "";
  const panel = searchParams.get("panel") ?? "";

  const rawPageSize = Number(searchParams.get("pageSize") ?? "10");
  const pageSize = PAGE_SIZE_OPTIONS.some((o) => o.value === rawPageSize) ? rawPageSize : 10;

  const [showTagsPanel, setShowTagsPanel] = useState(
    panel === "tags" || Boolean(activeTag),
  );

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (activeCategory && !post.categories.includes(activeCategory)) return false;
      if (activeTag && !post.tags.includes(activeTag)) return false;
      return true;
    });
  }, [activeCategory, activeTag]);

  const totalWordCount = useMemo(
    () => filteredPosts.reduce((sum, post) => sum + post.wordCount, 0),
    [filteredPosts],
  );

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isFinite(rawPage)
    ? Math.min(Math.max(1, Math.floor(rawPage)), totalPages)
    : 1;

  const visiblePosts = useMemo(() => {
    if (pageSize === 0) return filteredPosts;
    const start = (currentPage - 1) * pageSize;
    return filteredPosts.slice(start, start + pageSize);
  }, [filteredPosts, currentPage, pageSize]);

  // Group current page posts by year for clean timeline headers
  const groupedByYear = useMemo(() => {
    const groups: Array<{ year: string; items: typeof visiblePosts }> = [];
    for (const post of visiblePosts) {
      const year = formatDate(post.date, "year");
      const last = groups[groups.length - 1];
      if (last && last.year === year) {
        last.items.push(post);
      } else {
        groups.push({ year, items: [post] });
      }
    }
    return groups;
  }, [visiblePosts]);

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { preventScrollReset: false });
  };

  const handleCategoryChange = (catKey: string) => {
    updateParams({
      category: catKey === activeCategory ? null : catKey,
      page: "1",
      panel: null,
    });
  };

  const handleTagChange = (tagName: string) => {
    updateParams({
      tag: tagName === activeTag ? null : tagName,
      page: "1",
      panel: null,
    });
  };

  const handlePageSizeChange = (nextSize: number) => {
    updateParams({
      pageSize: nextSize === 10 ? null : String(nextSize),
      page: "1",
    });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage <= 1 ? null : String(nextPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isTagsVisible = showTagsPanel || panel === "tags" || Boolean(activeTag);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 lg:px-8">
      {/* Header & Filters */}
      <header className="mb-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--fg)]">
              文章
            </h1>
            <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
              共 {filteredPosts.length} 篇 · 共 {totalWordCount.toLocaleString("zh-CN")} 字
              {activeCategory ? ` · 分类「${getCategoryName(activeCategory)}」` : ""}
              {activeTag ? ` · 标签 #${activeTag}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTagsPanel((v) => !v)}
              className={`tag-pill ${isTagsVisible ? "tag-pill-active" : ""}`}
            >
              <Tag size={13} trigger="parent" />
              <span>按标签筛选 ({tags.length})</span>
            </button>

            {(activeCategory || activeTag) && (
              <button
                type="button"
                onClick={() => updateParams({ category: null, tag: null, page: null, panel: null })}
                className="rounded-full px-3 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
              >
                清除筛选
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div
          aria-label="文章分类"
          className={`mt-5 flex flex-wrap items-center gap-2 rounded-2xl border p-3 transition-colors ${
            panel === "categories"
              ? "border-[var(--accent)]/40 bg-[var(--accent-soft)]/35"
              : "border-[var(--border)] bg-[var(--bg-elevated)]"
          }`}
        >
          <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-[var(--fg-muted)]">
            <Folder size={14} />
            分类
          </span>
          <button
            type="button"
            onClick={() => updateParams({ category: null, page: "1", panel: null })}
            className={`tag-pill ${!activeCategory ? "tag-pill-active" : ""}`}
          >
            全部 <span className="text-[11px] opacity-65">{posts.length}</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleCategoryChange(cat.key)}
              className={`tag-pill ${activeCategory === cat.key ? "tag-pill-active" : ""}`}
            >
              {cat.name} <span className="text-[11px] opacity-65">{cat.count}</span>
            </button>
          ))}
        </div>

        {/* Expandable Tag Filter Cloud */}
        {isTagsVisible && (
          <div className="mt-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
            {tags.map((tag) => (
              <button
                key={tag.name}
                type="button"
                onClick={() => handleTagChange(tag.name)}
                className={`tag-pill ${activeTag === tag.name ? "tag-pill-active" : ""}`}
              >
                <span>#{tag.name}</span>
                <span className="text-[11px] opacity-60">{tag.count}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Timeline + Horizontal Single-Row Cover Cards */}
      {visiblePosts.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <p className="text-sm text-[var(--fg-secondary)]">当前筛选条件下暂时没有文章。</p>
          <button
            type="button"
            onClick={() => updateParams({ category: null, tag: null, page: null })}
            className="mt-4 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            查看全部文章
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedByYear.map((group) => (
            <section key={group.year} aria-label={`${group.year} 年文章`}>
              {/* Year Anchor */}
              <div className="mb-4 flex items-center gap-3">
                <span className="font-display text-2xl font-bold text-[var(--fg)]">
                  {group.year}
                </span>
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span className="text-xs text-[var(--fg-muted)]">{group.items.length} 篇</span>
              </div>

              {/* Timeline Stream */}
              <div className="relative space-y-5 pl-6 sm:pl-8">
                {/* Continuous gentle vertical line */}
                <span
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 left-[7px] w-px bg-gradient-to-b from-[var(--accent)]/60 via-[var(--border-strong)] to-transparent sm:left-[9px]"
                />

                {group.items.map((post, idx) => (
                  <motion.article
                    key={post.slug}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(idx * 0.035, 0.25),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative"
                  >
                    {/* Timeline Node Dot */}
                    <span
                      aria-hidden="true"
                      className="absolute top-6 -left-6 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--bg)] sm:-left-8 sm:h-5 sm:w-5"
                    >
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-elevated)] transition-transform duration-200 group-hover:scale-125" />
                    </span>

                    {/* Single-Row Horizontal Cover Card */}
                    <Link
                      to={`/blog/${encodeURIComponent(post.slug)}`}
                      className="surface-card surface-card-interactive group grid overflow-hidden sm:grid-cols-[230px_minmax(0,1fr)]"
                    >
                      {/* Cover */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-subtle)] sm:aspect-auto sm:min-h-[168px]">
                        {post.cover ? (
                          <img
                            src={post.cover}
                            alt={post.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] sm:absolute sm:inset-0"
                          />
                        ) : (
                          <div className="flex h-full min-h-[160px] w-full items-center justify-center bg-gradient-to-br from-[var(--accent-soft)] to-[var(--bg-subtle)] font-display text-lg text-[var(--accent)]">
                            {post.title.slice(0, 2)}
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--fg-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={13} />
                              {formatDate(post.date)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FileText size={13} />
                              {post.wordCount.toLocaleString("zh-CN")} 字
                            </span>
                            {post.categories.map((cat) => (
                              <span
                                key={cat}
                                className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-hover)]"
                              >
                                {getCategoryName(cat)}
                              </span>
                            ))}
                          </div>

                          <h2 className="mt-2.5 text-lg font-semibold leading-snug text-[var(--fg)] transition-colors group-hover:text-[var(--accent-hover)]">
                            {post.title}
                          </h2>

                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--fg-secondary)]">
                            {post.description}
                          </p>
                        </div>

                        {post.tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {post.tags.slice(0, 5).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[11px] text-[var(--fg-muted)]"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </Link>
                  </motion.article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Pagination Bar + Page Size Selector */}
      {filteredPosts.length > 0 && (
        <nav
          aria-label="文章分页"
          className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-6 sm:flex-row"
        >
          {/* Per-page selector */}
          <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <span>每页显示</span>
            <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handlePageSizeChange(opt.value)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    pageSize === opt.value
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--fg-secondary)] hover:text-[var(--fg)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Page navigation */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => handlePageChange(currentPage - 1)}
                aria-label="上一页"
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} trigger="parent" />
                <span>上一页</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => handlePageChange(pageNum)}
                  aria-current={pageNum === currentPage ? "page" : undefined}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                    pageNum === currentPage
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/40 hover:text-[var(--accent-hover)]"
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                aria-label="下一页"
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>下一页</span>
                <ChevronRight size={15} trigger="parent" />
              </button>
            </div>
          )}
        </nav>
      )}
    </div>
  );
}
