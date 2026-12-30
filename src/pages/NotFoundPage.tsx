import { Link } from "react-router";
import { ArrowLeft } from "@/components/Icons";
import { usePageMeta } from "@/lib/seo";

export function NotFoundPage() {
  usePageMeta({ title: "页面走丢了", noindex: true });

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="font-display text-6xl font-bold text-[var(--accent)]">404</p>
      <h1 className="font-display mt-4 text-2xl font-bold text-[var(--fg)]">
        这颗橘子滚丢了
      </h1>
      <p className="mt-2 text-sm text-[var(--fg-secondary)]">
        正在访问的页面消失了 TwT 哪去了呢？
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
      >
        <ArrowLeft size={16} trigger="parent" />
        <span>回到首页</span>
      </Link>
    </div>
  );
}
