import { Link } from "react-router";
import { ArrowLeft, Printer } from "@/components/Icons";
import { ProseHtml } from "@/components/ProseHtml";
import { profile, resume } from "@/lib/content";
import { usePageMeta } from "@/lib/seo";

export function ResumePage() {
  usePageMeta({
    title: resume.title,
    description: `${profile.author.name} 的个人简历`,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
        >
          <ArrowLeft size={14} trigger="parent" />
          <span>返回首页</span>
        </Link>

        <div className="flex items-center gap-3">
          {resume.updated && (
            <span className="text-xs text-[var(--fg-muted)]">更新于 {resume.updated}</span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-hover)] transition-colors hover:bg-[var(--accent)] hover:text-white"
          >
            <Printer size={15} trigger="parent" />
            <span>打印 / 导出 PDF</span>
          </button>
        </div>
      </div>

      <article className="surface-card print-sheet p-7 sm:p-11">
        <ProseHtml html={resume.html} />
      </article>
    </div>
  );
}
