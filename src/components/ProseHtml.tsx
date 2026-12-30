import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";

interface ProseHtmlProps {
  html: string;
  enableCodeCopy?: boolean;
}

const COPY_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
const CHECK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

export function ProseHtml({ html, enableCodeCopy = true }: ProseHtmlProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Attach language label + copy button to Shiki code blocks cleanly after hydration
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !enableCodeCopy) return;

    const cleanups: Array<() => void> = [];
    const blocks = root.querySelectorAll<HTMLPreElement>("pre.shiki");

    blocks.forEach((pre) => {
      if (pre.parentElement?.classList.contains("code-block-wrap")) return;

      const wrapper = document.createElement("div");
      wrapper.className = "code-block-wrap";
      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const rawLang = (pre.getAttribute("data-language") ?? "").trim();
      const toolbar = document.createElement("div");
      toolbar.className = "code-block-toolbar";

      if (rawLang && rawLang !== "text") {
        const langBadge = document.createElement("span");
        langBadge.className = "code-block-lang";
        langBadge.textContent = rawLang;
        toolbar.appendChild(langBadge);
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy-btn";
      btn.setAttribute("aria-label", "复制代码");
      btn.innerHTML = `${COPY_SVG}<span>复制</span>`;

      let timer: number | undefined;
      const onClick = async () => {
        const codeText = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
        const ok = await copyText(codeText);
        if (!ok) return;
        btn.classList.add("is-copied");
        btn.innerHTML = `${CHECK_SVG}<span>已复制</span>`;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.innerHTML = `${COPY_SVG}<span>复制</span>`;
        }, 1800);
      };

      btn.addEventListener("click", onClick);
      toolbar.appendChild(btn);
      wrapper.appendChild(toolbar);

      cleanups.push(() => {
        window.clearTimeout(timer);
        btn.removeEventListener("click", onClick);
      });
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [html, enableCodeCopy]);

  // Smooth client-side navigation for internal relative links inside Markdown
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const anchor = (e.target as HTMLElement | null)?.closest("a");
    if (!anchor) return;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;

    const href = anchor.getAttribute("href");
    if (!href || !href.startsWith("/") || href.startsWith("//")) return;

    e.preventDefault();
    navigate(href);
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="prose-warm"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
