import { motion } from "motion/react";
import { Link } from "react-router";
import {
  FileText,
  GitHubIcon,
  Mail,
  Send,
  Tag,
  XBrandIcon,
} from "@/components/Icons";
import { ProseHtml } from "@/components/ProseHtml";
import { TypographyBanner } from "@/components/TypographyBanner";
import { categories, homeHtml, posts, profile, tags } from "@/lib/content";
import { usePageMeta } from "@/lib/seo";
import type { SocialLink } from "@/types/content";

function SocialIcon({ icon }: { icon: SocialLink["icon"] }) {
  switch (icon) {
    case "github":
      return <GitHubIcon size={17} />;
    case "twitter":
      return <XBrandIcon size={16} />;
    case "mail":
      return <Mail size={17} trigger="parent" />;
    case "send":
      return <Send size={17} trigger="parent" />;
  }
}

export function HomePage() {
  usePageMeta({ description: profile.siteDescription });

  const stats = [
    { label: "文章", value: posts.length, to: "/blog" },
    { label: "分类", value: categories.length, to: "/blog?panel=categories" },
    { label: "标签", value: tags.length, to: "/blog?panel=tags" },
  ];

  return (
    <div>
      {/* 1/2-screen interactive typography silhouette banner fused with header */}
      <TypographyBanner />

      {/* Main two-column area below the banner */}
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
          {/* Left column: 3 gentle floating cards */}
          <motion.aside
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 lg:sticky lg:top-22"
          >
            {/* Card 1: Profile */}
            <section className="surface-card surface-card-interactive p-6 text-center">
              <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--accent-soft-strong)] bg-[var(--bg)] p-1 shadow-sm transition-transform duration-300 hover:scale-[1.03]">
                <img
                  src={profile.author.avatar}
                  alt={`${profile.author.name} 的头像`}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>

              <h1 className="font-display mt-4 text-xl font-bold tracking-wide text-[var(--fg)]">
                {profile.author.name}
              </h1>

              <div className="mt-2.5 space-y-1.5 text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                {profile.author.bio.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>

              {/* Social icons + Resume link in the same bar */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-[var(--border)] pt-4">
                {profile.socials.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                    aria-label={item.label}
                    title={item.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
                  >
                    <SocialIcon icon={item.icon} />
                  </a>
                ))}

                <Link
                  to="/resume"
                  title="查看个人简历"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-hover)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:text-white"
                >
                  <FileText size={15} trigger="parent" />
                  <span>简历</span>
                </Link>
              </div>
            </section>

            {/* Card 2: Site Stats (1 row: posts / categories / tags) */}
            <section aria-label="站点内容统计" className="surface-card surface-card-interactive p-3">
              <div className="grid grid-cols-3 divide-x divide-[var(--border)]">
                {stats.map((stat) => (
                  <Link
                    key={stat.label}
                    to={stat.to}
                    className="group flex flex-col items-center rounded-xl py-2.5 transition-colors hover:bg-[var(--accent-soft)]/70"
                  >
                    <span className="font-display text-lg font-bold text-[var(--fg)] transition-colors group-hover:text-[var(--accent-hover)]">
                      {stat.value}
                    </span>
                    <span className="mt-0.5 text-xs text-[var(--fg-muted)] transition-colors group-hover:text-[var(--accent-hover)]">
                      {stat.label}
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Card 3: Post Tags */}
            <section aria-label="文章标签" className="surface-card surface-card-interactive p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--fg)]">
                  <Tag size={15} className="text-[var(--accent)]" />
                  <span>文章标签</span>
                </h2>
                <Link
                  to="/blog?panel=tags"
                  className="text-xs text-[var(--fg-muted)] transition-colors hover:text-[var(--accent-hover)]"
                >
                  全部 →
                </Link>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tags.slice(0, 20).map((tag) => (
                  <Link
                    key={tag.name}
                    to={`/blog?tag=${encodeURIComponent(tag.name)}`}
                    className="tag-pill"
                  >
                    <span>#{tag.name}</span>
                    <span className="text-[11px] opacity-60">{tag.count}</span>
                  </Link>
                ))}
              </div>
            </section>
          </motion.aside>

          {/* Right column: Markdown-driven intro content */}
          <motion.article
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="surface-card p-6 sm:p-9 lg:p-10"
          >
            <ProseHtml html={homeHtml} />
          </motion.article>
        </div>
      </div>
    </div>
  );
}
