import { motion } from "motion/react";
import { ArrowUpRight, Sparkles } from "@/components/Icons";
import { profile, projects } from "@/lib/content";
import { usePageMeta } from "@/lib/seo";

export function ProjectsPage() {
  usePageMeta({
    title: "项目",
    description: `${profile.author.name} 个人作品与项目。`,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 lg:px-8">
      <header className="mb-9">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--fg)]">项目</h1>
        <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
          一些正在打造或者已经完成的作品和项目。
        </p>
      </header>

      {projects.length === 0 ? (
        <div className="surface-card p-10 text-center sm:p-14">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles size={22} />
          </div>
          <h2 className="font-display mt-4 text-xl font-bold text-[var(--fg)]">
            新作品正在酝酿中
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--fg-secondary)]">
            在 <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">content/projects/</code>{" "}
            中添加 Markdown 文件并将 <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">draft</code>{" "}
            设为 <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">false</code>，项目卡片就会自动出现在这里。
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {projects.map((project, idx) => (
            <motion.article
              key={project.slug}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="surface-card surface-card-interactive flex flex-col justify-between overflow-hidden p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-[var(--fg)]">{project.title}</h2>
                  {project.status && (
                    <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-hover)]">
                      {project.status}
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
                  {project.description}
                </p>

                {project.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[11px] text-[var(--fg-muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {project.links.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
                  {project.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target={link.href.startsWith("http") ? "_blank" : undefined}
                      rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight size={13} trigger="parent" />
                    </a>
                  ))}
                </div>
              )}
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
