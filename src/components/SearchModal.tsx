import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { formatDate, getCategoryName, searchPosts } from "@/lib/content";
import { CloseIcon, Search } from "./Icons";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => searchPosts(query), [query]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
    setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleSelect = (slug: string) => {
    onClose();
    navigate(`/blog/${encodeURIComponent(slug)}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-[12vh] backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="站内搜索"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
              <Search size={18} className="shrink-0 text-[var(--accent)]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索文章标题、标签、分类或正文…"
                className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭搜索"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {!query.trim() ? (
                <p className="px-4 py-8 text-center text-sm text-[var(--fg-muted)]">
                  输入关键词开始搜索，支持多词组合与标签匹配
                </p>
              ) : results.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-[var(--fg-muted)]">
                  没有找到与 “{query}” 相关的文章
                </p>
              ) : (
                <ul className="space-y-1">
                  {results.slice(0, 12).map((doc) => (
                    <li key={doc.slug}>
                      <button
                        type="button"
                        onClick={() => handleSelect(doc.slug)}
                        className="w-full rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-[var(--accent-soft)]"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium text-[var(--fg)]">{doc.title}</span>
                          <span className="shrink-0 text-xs text-[var(--fg-muted)]">
                            {formatDate(doc.date)}
                          </span>
                        </div>
                        {doc.description && (
                          <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                            {doc.description}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {doc.categories.map((cat) => (
                            <span
                              key={cat}
                              className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--fg-secondary)]"
                            >
                              {getCategoryName(cat)}
                            </span>
                          ))}
                          {doc.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="text-[11px] text-[var(--fg-muted)]">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg)]/60 px-4 py-2 text-[11px] text-[var(--fg-muted)]">
              <span>共检索 {results.length > 0 ? `${results.length} 条结果` : "站内文章"}</span>
              <span>ESC 关闭</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
