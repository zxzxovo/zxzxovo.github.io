import siteContent from "virtual:site-content";
import type { PostMeta, SearchDocument } from "@/types/content";

export const {
  profile,
  homeHtml,
  resume,
  posts,
  categories,
  tags,
  projects,
  friends,
  searchIndex,
} = siteContent;

const postBodyCache = new Map<string, string>();

export function getSyncPostHtml(slug: string): string | undefined {
  if (siteContent.getSsrPostHtml) {
    return siteContent.getSsrPostHtml(slug);
  }
  const cached = postBodyCache.get(slug);
  if (cached !== undefined) return cached;

  if (typeof document !== "undefined") {
    const el = document.getElementById("__INITIAL_POST_BODY__");
    if (el && el.getAttribute("data-slug") === slug && el.textContent) {
      try {
        const html = JSON.parse(el.textContent) as string;
        postBodyCache.set(slug, html);
        return html;
      } catch {
        // ignore malformed inline payload
      }
    }
  }
  return undefined;
}

export async function loadPostHtml(slug: string): Promise<string> {
  const existing = getSyncPostHtml(slug);
  if (existing !== undefined) return existing;
  const html = await siteContent.loadPostHtml(slug);
  postBodyCache.set(slug, html);
  return html;
}

export function getPostBySlug(rawSlug: string): PostMeta | undefined {
  const decoded = safeDecode(rawSlug);
  return posts.find((p) => p.slug === decoded || p.slug === rawSlug);
}

export function getAdjacentPosts(slug: string): { prev?: PostMeta; next?: PostMeta } {
  const index = posts.findIndex((p) => p.slug === slug);
  if (index === -1) return {};
  return {
    prev: posts[index + 1], // older
    next: posts[index - 1], // newer
  };
}

export function getCategoryName(key: string): string {
  return profile.categories[key]?.name ?? key;
}

export function formatDate(iso: string, mode: "full" | "month-day" | "year" = "full"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  if (mode === "year") return String(year);
  if (mode === "month-day") return `${month}-${day}`;
  return `${year}-${month}-${day}`;
}

export function searchPosts(query: string): SearchDocument[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const terms = normalized.split(/\s+/).filter(Boolean);

  const scored = searchIndex
    .map((doc) => {
      const title = doc.title.toLowerCase();
      const desc = doc.description.toLowerCase();
      const tagsText = doc.tags.join(" ").toLowerCase();
      const catsText = doc.categories.map(getCategoryName).join(" ").toLowerCase();
      const excerpt = doc.excerpt.toLowerCase();

      let score = 0;
      for (const term of terms) {
        let matched = false;
        if (title.includes(term)) {
          score += 10;
          matched = true;
        }
        if (tagsText.includes(term) || catsText.includes(term)) {
          score += 6;
          matched = true;
        }
        if (desc.includes(term)) {
          score += 4;
          matched = true;
        }
        if (excerpt.includes(term)) {
          score += 2;
          matched = true;
        }
        if (!matched) return { doc, score: 0 };
      }
      return { doc, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || Date.parse(b.doc.date) - Date.parse(a.doc.date));

  return scored.map((item) => item.doc);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
