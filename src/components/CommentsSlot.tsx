import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/content";
import { MessageCircle } from "./Icons";

interface CommentsSlotProps {
  pageKey: string;
  pageTitle: string;
  title?: string;
  subtitle?: string;
}

export function CommentsSlot({
  pageKey,
  pageTitle,
  title = "评论区",
  subtitle,
}: CommentsSlotProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const server =
    (import.meta.env.VITE_ARTALK_SERVER as string | undefined) || profile.comments?.server;
  const site =
    (import.meta.env.VITE_ARTALK_SITE as string | undefined) ||
    profile.comments?.site ||
    profile.siteName;

  // Lazy-trigger Artalk initialization when scrolled near the comments section
  useEffect(() => {
    if (!server) return;
    const target = sectionRef.current;
    if (!target || shouldLoad) return;

    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [server, shouldLoad]);

  // Dynamically import and mount Artalk on the client only (SSR-safe)
  useEffect(() => {
    if (!shouldLoad || !server || !containerRef.current) return;

    let cancelled = false;
    let instance: { destroy: () => void; setDarkMode: (dark: boolean) => void } | null = null;
    let themeObserver: MutationObserver | null = null;

    setStatus("loading");

    Promise.all([import("artalk"), import("artalk/dist/Artalk.css")])
      .then(([mod]) => {
        if (cancelled || !containerRef.current) return;
        const Artalk = mod.default;
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";

        instance = Artalk.init({
          el: containerRef.current,
          pageKey,
          pageTitle,
          server,
          site,
          darkMode: isDark,
          locale: "zh-CN",
          placeholder: "说点什么吧，支持 Markdown 语法～",
          noComment: "还没有人留言，来抢个沙发吧 🍊",
        });

        setStatus("ready");

        // Keep Artalk dark mode synced whenever data-theme changes
        themeObserver = new MutationObserver(() => {
          const nextDark = document.documentElement.getAttribute("data-theme") === "dark";
          instance?.setDarkMode(nextDark);
        });
        themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["data-theme"],
        });
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      themeObserver?.disconnect();
      try {
        instance?.destroy();
      } catch {
        // ignore cleanup errors if DOM already unmounted
      }
    };
  }, [shouldLoad, server, site, pageKey, pageTitle]);

  return (
    <section
      ref={sectionRef}
      aria-label={title}
      data-comments-key={pageKey}
      className="no-print surface-card mt-12 p-6 sm:p-8"
    >
      <div className="mb-5">
        <div className="flex items-center gap-2.5 text-base font-semibold text-[var(--fg)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-hover)]">
            <MessageCircle size={17} />
          </span>
          <h2 className="font-display text-lg font-bold">{title}</h2>
        </div>
        {subtitle && <p className="mt-2 text-xs text-[var(--fg-secondary)]">{subtitle}</p>}
      </div>

      {!server ? (
        <p className="text-sm text-[var(--fg-muted)]">
          暂未配置评论服务地址，请在 <code>content/profile.json</code> 中设置{" "}
          <code>comments.server</code>。
        </p>
      ) : (
        <>
          {status === "loading" && (
            <p className="py-6 text-center text-xs text-[var(--fg-muted)]">正在加载评论区…</p>
          )}
          {status === "error" && (
            <p className="py-6 text-center text-xs text-[var(--fg-muted)]">
              评论组件加载失败，请检查评论服务 <code>{server}</code> 是否可访问。
            </p>
          )}
          <div ref={containerRef} />
        </>
      )}
    </section>
  );
}
