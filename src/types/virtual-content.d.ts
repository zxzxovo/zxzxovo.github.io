/// <reference types="vite/client" />

declare module "virtual:site-content" {
  import type { SiteContentBundle } from "@/types/content";
  const content: SiteContentBundle;
  export default content;
}
