import { profile } from "@/lib/content";
import { GitHubIcon, RssIcon } from "./Icons";

export function Footer() {
  const { copyrightYears, owner, githubUrl } = profile.footer;

  return (
    <footer className="no-print mt-20 border-t border-[var(--border)]">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-3 px-4 py-7 text-xs text-[var(--fg-muted)] sm:grid-cols-3 sm:px-6 lg:px-8">
        <p className="text-center sm:text-left">
          © {copyrightYears} {owner} · 版权所有
        </p>

        <p className="font-display text-center text-[13px] tracking-wide text-[var(--fg-secondary)]">
          “我们被我们塑造的东西所塑造着”
        </p>

        <div className="flex items-center justify-center gap-1.5 sm:justify-end">
          <a
            href="/rss.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
          >
            <RssIcon size={14} />
            <span>RSS</span>
          </a>

          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
          >
            <GitHubIcon size={15} />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
