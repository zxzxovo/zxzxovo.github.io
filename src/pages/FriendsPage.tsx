import { motion } from "motion/react";
import { CommentsSlot } from "@/components/CommentsSlot";
import { ArrowUpRight, GitHubIcon, Heart } from "@/components/Icons";
import { friends, profile } from "@/lib/content";
import { usePageMeta } from "@/lib/seo";

const FRIENDS_PR_URL =
  "https://github.com/zxzxovo/zxzxovo.github.io/edit/main/content/friends.toml";

export function FriendsPage() {
  usePageMeta({
    title: "友链",
    description: `${profile.siteName}的友情链接与互联网邻居。`,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 lg:px-8">
      <header className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--fg)]">友链</h1>
          <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
            我的互联网朋友们！
          </p>
        </div>

        <a
          href={FRIENDS_PR_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-4 py-2 text-xs font-medium text-[var(--accent-hover)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:text-white"
        >
          <GitHubIcon size={15} />
          <span>通过 PR 添加 / 修改友链</span>
          <ArrowUpRight size={15} trigger="parent" />
        </a>
      </header>

      {friends.length === 0 ? (
        <div className="surface-card p-10 text-center sm:p-14">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Heart size={22} />
          </div>
          <h2 className="font-display mt-4 text-xl font-bold text-[var(--fg)]">
            虚位以待，欢迎来串门
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--fg-secondary)]">
            在 <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">content/friends.toml</code>{" "}
            中添加 <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">[[friends]]</code> 条目即可展示友链卡片。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {friends.map((friend, idx) => (
            <motion.a
              key={friend.url}
              href={friend.url}
              target="_blank"
              rel="noreferrer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="surface-card surface-card-interactive group flex items-start gap-3.5 p-5"
            >
              {friend.avatar ? (
                <img
                  src={friend.avatar}
                  alt={friend.title}
                  loading="lazy"
                  className="h-11 w-11 shrink-0 rounded-full border border-[var(--border)] object-cover"
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-display text-base font-bold text-[var(--accent-hover)]">
                  {friend.title.slice(0, 1)}
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="truncate font-semibold text-[var(--fg)] transition-colors group-hover:text-[var(--accent-hover)]">
                    {friend.title}
                  </h2>
                  <ArrowUpRight
                    size={20}
                    trigger="parent"
                    className="shrink-0 text-[var(--fg-muted)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]"
                  />
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
                  {friend.description}
                </p>
              </div>
            </motion.a>
          ))}
        </div>
      )}

      <CommentsSlot
        pageKey="/friends"
        pageTitle="友链"
        title="留言区"
        subtitle="欢迎在这里打个招呼、互换友链，或直接点击右上角按钮提交 PR。"
      />
    </div>
  );
}
