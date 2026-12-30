import { useEffect } from "react";
import { profile } from "./content";

export interface PageMeta {
  title?: string;
  description?: string;
  path?: string;
  type?: "website" | "article";
  image?: string;
  noindex?: boolean;
}

export function buildDocumentTitle(title?: string): string {
  return title ? `${title} · ${profile.siteName}` : profile.siteName;
}

export function usePageMeta(meta: PageMeta) {
  useEffect(() => {
    document.title = buildDocumentTitle(meta.title);

    const desc = meta.description || profile.siteDescription;
    let descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!descEl) {
      descEl = document.createElement("meta");
      descEl.name = "description";
      document.head.appendChild(descEl);
    }
    descEl.content = desc;
  }, [meta.title, meta.description]);
}
