import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { profile } from "@/lib/content";
import { CloseIcon, Menu, Moon, Search, Sun } from "./Icons";

interface HeaderProps {
  isHome: boolean;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { label: "首页", to: "/" },
  { label: "文章", to: "/blog" },
  { label: "项目", to: "/projects" },
  { label: "友链", to: "/friends" },
] as const;

export function Header({ isHome, theme, onToggleTheme, onOpenSearch }: HeaderProps) {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isActive = (to: string) => {
    if (to === "/") return location.pathname === "/";
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  // On Home, fuse seamlessly with the Banner at the top; transition smoothly to frosted sticky bar on scroll
  const isFused = isHome && !scrolled && !mobileMenuOpen;

  return (
    <header
      className={`no-print z-40 w-full transition-all duration-300 ${
        isHome ? "fixed top-0 inset-x-0" : "sticky top-0"
      } ${
        isFused
          ? "border-b border-transparent bg-transparent"
          : "border-b border-[var(--border)] bg-[var(--bg-header-scrolled)] backdrop-blur-md shadow-[0_2px_16px_-10px_rgba(45,38,34,0.12)]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Site Logo Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center text-[var(--fg)] transition-colors hover:text-[var(--accent-hover)]"
        >
          <span className="font-logo text-[1.38rem] leading-none font-normal tracking-[0.06em] sm:text-[1.52rem]">
            {profile.siteName}
          </span>
        </Link>

        {/* Right: Pure-text Navigation + Divider + 2 Action Buttons */}
        <div className="flex items-center">
          <nav aria-label="主导航" className="hidden items-center gap-1 sm:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 ${
                    active
                      ? "text-[var(--accent-hover)]"
                      : "text-[var(--fg-secondary)] hover:text-[var(--fg)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--accent-soft)]"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Visual divider separating nav items and utility buttons */}
          <span
            aria-hidden="true"
            className="mx-3 hidden h-4 w-px bg-[var(--border-strong)] sm:inline-block"
          />

          {/* Two utility buttons: Search + Theme toggle */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="搜索文章"
              title="搜索 (Ctrl / ⌘ + K)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
            >
              <Search size={18} trigger="parent" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "light" ? "切换到暗色模式" : "切换到亮色模式"}
              title={theme === "light" ? "切换到暗色模式" : "切换到亮色模式"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)]"
            >
              {theme === "light" ? (
                <Sun size={18} trigger="parent" />
              ) : (
                <Moon size={18} trigger="parent" />
              )}
            </button>

            {/* Mobile menu trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="展开导航菜单"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-hover)] sm:hidden"
            >
              {mobileMenuOpen ? <CloseIcon size={18} /> : <Menu size={18} trigger="parent" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            aria-label="移动端导航"
            className="overflow-hidden border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md sm:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                        : "text-[var(--fg-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
