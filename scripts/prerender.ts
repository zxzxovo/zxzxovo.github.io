import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadAllContent } from "./content-loader";

interface RenderResult {
  html: string;
}

interface RouteEntry {
  urlPath: string;
  outRelFile: string;
  title?: string;
  description: string;
  type?: "website" | "article";
  image?: string;
  noindex?: boolean;
  postSlug?: string;
  postHtml?: string;
}

type ViteManifest = Record<string, { file: string; src?: string }>;

function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function escapeAttr(str: string): string {
  return str.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function serializeSafeJsonScript(slug: string, html: string): string {
  const safeJson = JSON.stringify(html).replaceAll("<", "\\u003c");
  return `<script id="__INITIAL_POST_BODY__" type="application/json" data-slug="${escapeAttr(slug)}">${safeJson}</script>`;
}

function resolveBuiltAssetUrl(
  manifest: ViteManifest | null,
  viteAssetPath: string | undefined,
  siteUrl: string,
): string | undefined {
  if (!manifest || !viteAssetPath) return undefined;
  const manifestKey = viteAssetPath.replace(/^\//, "");
  const entry = manifest[manifestKey];
  if (!entry?.file) return undefined;
  return new URL(`/${entry.file.replace(/^\//, "")}`, siteUrl).toString();
}

function buildHeadTags(route: RouteEntry, siteName: string, siteUrl: string): string {
  const fullTitle = route.title ? `${route.title} · ${siteName}` : siteName;
  const canonicalUrl = new URL(route.urlPath, siteUrl).toString();
  const twitterCard = route.image ? "summary_large_image" : "summary";
  const lines = [
    `<meta name="description" content="${escapeAttr(route.description)}" />`,
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="${escapeAttr(siteName)}" />`,
    `<meta property="og:type" content="${route.type ?? "website"}" />`,
    `<meta property="og:title" content="${escapeAttr(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeAttr(route.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`,
  ];
  if (route.image) {
    lines.push(`<meta property="og:image" content="${escapeAttr(route.image)}" />`);
    lines.push(`<meta property="og:image:alt" content="${escapeAttr(fullTitle)}" />`);
  }
  lines.push(`<meta name="twitter:card" content="${twitterCard}" />`);
  lines.push(`<meta name="twitter:title" content="${escapeAttr(fullTitle)}" />`);
  lines.push(`<meta name="twitter:description" content="${escapeAttr(route.description)}" />`);
  if (route.image) {
    lines.push(`<meta name="twitter:image" content="${escapeAttr(route.image)}" />`);
  }
  if (route.noindex) {
    lines.push(`<meta name="robots" content="noindex, nofollow" />`);
  }
  return lines.join("\n    ");
}

async function main() {
  const rootDir = process.cwd();
  const distDir = path.join(rootDir, "dist");
  const ssrEntryPath = path.join(rootDir, "dist-ssr", "entry-server.js");
  const templatePath = path.join(distDir, "index.html");
  const manifestPath = path.join(distDir, ".vite", "manifest.json");

  if (!fs.existsSync(templatePath)) {
    throw new Error("Missing dist/index.html. Run `bun run build:client` first.");
  }
  if (!fs.existsSync(ssrEntryPath)) {
    throw new Error("Missing dist-ssr/entry-server.js. Run `bun run build:ssr` first.");
  }

  const template = fs.readFileSync(templatePath, "utf-8");
  const manifest: ViteManifest | null = fs.existsSync(manifestPath)
    ? (JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as ViteManifest)
    : null;
  const serverModule = await import(pathToFileURL(ssrEntryPath).href);
  const render: (url: string) => RenderResult = serverModule.render;

  const content = await loadAllContent(rootDir);
  const { siteName, siteUrl, siteDescription } = content.profile;
  const defaultOgImage = resolveBuiltAssetUrl(manifest, content.avatarAssetPath, siteUrl);

  const routes: RouteEntry[] = [
    {
      urlPath: "/",
      outRelFile: "index.html",
      description: siteDescription,
      image: defaultOgImage,
    },
    {
      urlPath: "/resume",
      outRelFile: "resume/index.html",
      title: content.resume.title,
      description: `${content.profile.author.name} 的个人简历`,
      image: defaultOgImage,
    },
    {
      urlPath: "/blog",
      outRelFile: "blog/index.html",
      title: "文章",
      description: `${siteName}的全部文章归档与时间轴`,
      image: defaultOgImage,
    },
    {
      urlPath: "/projects",
      outRelFile: "projects/index.html",
      title: "项目",
      description: `${content.profile.author.name} 的个人作品与项目列表`,
      image: defaultOgImage,
    },
    {
      urlPath: "/friends",
      outRelFile: "friends/index.html",
      title: "友链",
      description: `${siteName}的友情链接`,
      image: defaultOgImage,
    },
    {
      urlPath: "/404",
      outRelFile: "404.html",
      title: "页面走丢了",
      description: "未找到对应页面",
      noindex: true,
    },
  ];

  for (const post of content.posts) {
    const encodedSlug = encodeURIComponent(post.slug);
    const coverImage =
      resolveBuiltAssetUrl(manifest, post.coverAssetPath, siteUrl) ?? defaultOgImage;
    routes.push({
      urlPath: `/blog/${encodedSlug}`,
      outRelFile: path.join("blog", post.slug, "index.html"),
      title: post.title,
      description: post.description || post.excerpt,
      type: "article",
      image: coverImage,
      postSlug: post.slug,
      postHtml: post.html,
    });
  }

  for (const route of routes) {
    const { html } = render(route.urlPath);
    const fullTitle = route.title ? `${route.title} · ${siteName}` : siteName;
    const headTags = buildHeadTags(route, siteName, siteUrl);
    const inlineData =
      route.postSlug && route.postHtml
        ? serializeSafeJsonScript(route.postSlug, route.postHtml)
        : "";

    const finalHtml = template
      .replace("<!--app-head-->", headTags)
      .replace(/<title>.*?<\/title>/, `<title>${escapeXml(fullTitle)}</title>`)
      .replace("<!--app-html-->", html)
      .replace("<!--app-data-->", inlineData);

    const targetPath = path.join(distDir, route.outRelFile);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, finalHtml, "utf-8");
  }

  // Generate RSS feed
  const rssItems = content.posts
    .map((post) => {
      const link = new URL(`/blog/${encodeURIComponent(post.slug)}/`, siteUrl).toString();
      const pubDate = new Date(post.date).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(post.description || post.excerpt)}</description>
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(siteDescription)}</description>
    <language>zh-CN</language>
    <atom:link href="${escapeXml(new URL("/rss.xml", siteUrl).toString())}" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(distDir, "rss.xml"), rssXml, "utf-8");

  // Generate Sitemap
  const sitemapUrls = routes
    .filter((r) => !r.noindex)
    .map((r) => {
      const loc = new URL(r.urlPath === "/" ? "/" : `${r.urlPath}/`, siteUrl).toString();
      return `  <url><loc>${escapeXml(loc)}</loc></url>`;
    })
    .join("\n");

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls}
</urlset>
`;
  fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemapXml, "utf-8");

  // Generate robots.txt
  const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${new URL("/sitemap.xml", siteUrl).toString()}
`;
  fs.writeFileSync(path.join(distDir, "robots.txt"), robotsTxt, "utf-8");

  console.log(`Prerendered ${routes.length} routes + rss.xml + sitemap.xml + robots.txt`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
