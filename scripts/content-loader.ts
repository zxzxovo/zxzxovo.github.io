import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { toString as mdastToString } from "mdast-util-to-string";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { createHighlighter, type Highlighter } from "shiki";
import { parse as parseToml } from "smol-toml";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { z } from "zod";
import type {
  CategoryInfo,
  FriendItem,
  PostItem,
  ProjectItem,
  ResumeData,
  SearchDocument,
  SiteProfile,
  TagInfo,
  TocHeading,
} from "../src/types/content";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/;

const postFrontmatterSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  date: z.union([z.string(), z.date()]).transform((val) => {
    const str = val instanceof Date ? val.toISOString() : val.trim();
    if (!ISO_DATE_PATTERN.test(str) || Number.isNaN(Date.parse(str))) {
      throw new Error(`Invalid date format: ${str}`);
    }
    return str;
  }),
  updated: z
    .union([z.string(), z.date()])
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      const str = val instanceof Date ? val.toISOString() : val.trim();
      if (!ISO_DATE_PATTERN.test(str) || Number.isNaN(Date.parse(str))) {
        throw new Error(`Invalid updated date format: ${str}`);
      }
      return str;
    }),
  description: z.string().optional().default(""),
  cover: z.string().optional(),
  categories: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().optional().default(false),
});

const projectFrontmatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  status: z.string().optional(),
  order: z.number().optional().default(99),
  tags: z.array(z.string()).optional().default([]),
  cover: z.string().optional(),
  links: z
    .array(
      z.object({
        label: z.string().min(1),
        href: z.string().min(1),
      }),
    )
    .optional()
    .default([]),
  draft: z.boolean().optional().default(false),
});

const friendsFileSchema = z.object({
  friends: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        url: z.string().url(),
        avatar: z.string().url().optional(),
      }),
    )
    .optional()
    .default([]),
});

const profileSchema = z.object({
  siteName: z.string().min(1),
  siteUrl: z.string().url(),
  siteDescription: z.string().min(1),
  author: z.object({
    name: z.string().min(1),
    nickname: z.string().min(1),
    avatar: z.string().min(1),
    bio: z.array(z.string()),
  }),
  socials: z.array(
    z.object({
      label: z.string().min(1),
      href: z.string().min(1),
      icon: z.enum(["github", "twitter", "mail", "send"]),
    }),
  ),
  footer: z.object({
    copyrightYears: z.string().min(1),
    owner: z.string().min(1),
    githubUrl: z.string().url(),
  }),
  comments: z
    .object({
      server: z.string().url(),
      site: z.string().min(1),
    })
    .optional(),
  categories: z.record(
    z.string(),
    z.object({
      name: z.string().min(1),
      description: z.string(),
    }),
  ),
});

let highlighterPromise: Promise<Highlighter> | null = null;

async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: [
        "ts",
        "tsx",
        "js",
        "jsx",
        "json",
        "bash",
        "shell",
        "rust",
        "kotlin",
        "java",
        "xml",
        "html",
        "css",
        "toml",
        "yaml",
        "markdown",
        "astro",
        "python",
        "c",
        "cpp",
        "sql",
        "diff",
      ],
    });
  }
  return highlighterPromise;
}

function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function countWordsAndReadingTime(markdown: string): { wordCount: number; readingMinutes: number } {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~\-|]/g, " ");

  const cjkMatches = plain.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? [];
  const latinWords = plain
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const wordCount = cjkMatches.length + latinWords.length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 320));
  return { wordCount, readingMinutes };
}

function makePlainExcerpt(markdown: string, maxLength = 220): string {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$[^$]+\$/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength)}…` : cleaned;
}

export async function renderMarkdown(
  markdown: string,
): Promise<{ html: string; toc: TocHeading[] }> {
  const highlighter = await getHighlighter();
  const loadedLangs = new Set(highlighter.getLoadedLanguages());
  const toc: TocHeading[] = [];
  const slugCounter = new Map<string, number>();

  const rehypeShikiPlugin = () => {
    return (tree: any) => {
      visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
        if (
          node.tagName !== "pre" ||
          !parent ||
          typeof index !== "number" ||
          !Array.isArray(node.children) ||
          node.children.length === 0
        ) {
          return;
        }
        const codeNode = node.children[0];
        if (!codeNode || codeNode.type !== "element" || codeNode.tagName !== "code") {
          return;
        }
        const classNames: string[] = Array.isArray(codeNode.properties?.className)
          ? codeNode.properties.className
          : [];
        const langClass = classNames.find((c) => typeof c === "string" && c.startsWith("language-"));
        const rawLang = langClass ? langClass.slice("language-".length).toLowerCase() : "text";
        const lang = loadedLangs.has(rawLang) ? rawLang : "text";

        const rawCode = extractHastText(codeNode).replace(/\n$/, "");
        const hast = highlighter.codeToHast(rawCode, {
          lang,
          themes: {
            light: "github-light",
            dark: "github-dark",
          },
          defaultColor: false,
        });

        const preEl = hast.children.find(
          (child: any) => child.type === "element" && child.tagName === "pre",
        );
        if (preEl && preEl.type === "element") {
          preEl.properties = {
            ...preEl.properties,
            "data-language": rawLang,
          };
          parent.children[index] = preEl;
        }
      });
    };
  };

  const rehypeCollectToc = () => {
    return (tree: any) => {
      visit(tree, "element", (node: any) => {
        if (node.tagName === "h2" || node.tagName === "h3") {
          const depth = node.tagName === "h2" ? 2 : 3;
          const text = extractHastText(node).trim();
          if (!text) return;
          let slug = typeof node.properties?.id === "string" ? node.properties.id : slugifyHeading(text);
          if (!slug) slug = `section-${toc.length + 1}`;
          const count = slugCounter.get(slug) ?? 0;
          slugCounter.set(slug, count + 1);
          if (count > 0) {
            slug = `${slug}-${count}`;
            node.properties = { ...node.properties, id: slug };
          }
          toc.push({ depth, slug, text });
        }
      });
    };
  };

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeCollectToc)
    .use(rehypeKatex)
    .use(rehypeShikiPlugin)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown);

  return { html: String(file), toc };
}

function extractHastText(node: any): string {
  if (!node) return "";
  if (node.type === "text" && typeof node.value === "string") return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractHastText).join("");
  }
  return "";
}

function resolveLocalAsset(rootDir: string, baseFile: string, relPath: string): string {
  const absPath = path.resolve(path.dirname(baseFile), relPath);
  const contentRoot = path.resolve(rootDir, "content");
  if (!absPath.startsWith(contentRoot)) {
    throw new Error(`Asset path escapes content directory: ${relPath} in ${baseFile}`);
  }
  if (!fs.existsSync(absPath)) {
    throw new Error(`Missing referenced asset: ${relPath} (resolved ${absPath}) in ${baseFile}`);
  }
  const vitePath = "/" + path.relative(rootDir, absPath).split(path.sep).join("/");
  return vitePath;
}

export interface LoadedRawContent {
  profile: SiteProfile;
  avatarAssetPath: string;
  homeHtml: string;
  resume: ResumeData;
  posts: Array<PostItem & { coverAssetPath?: string }>;
  allPostFilesCount: number;
  categories: CategoryInfo[];
  tags: TagInfo[];
  projects: Array<ProjectItem & { coverAssetPath?: string }>;
  friends: FriendItem[];
  searchIndex: SearchDocument[];
}

export async function loadAllContent(rootDir: string): Promise<LoadedRawContent> {
  const contentDir = path.join(rootDir, "content");

  // 1. Profile
  const profilePath = path.join(contentDir, "profile.json");
  const rawProfile = JSON.parse(fs.readFileSync(profilePath, "utf-8"));
  const profile = profileSchema.parse(rawProfile);
  const avatarAssetPath = resolveLocalAsset(rootDir, profilePath, profile.author.avatar);

  // 2. Home markdown
  const homeMdPath = path.join(contentDir, "home.md");
  const homeParsed = matter(fs.readFileSync(homeMdPath, "utf-8"));
  const { html: homeHtml } = await renderMarkdown(homeParsed.content);

  // 3. Resume markdown
  const resumeMdPath = path.join(contentDir, "resume.md");
  const resumeParsed = matter(fs.readFileSync(resumeMdPath, "utf-8"));
  const { html: resumeHtml } = await renderMarkdown(resumeParsed.content);
  const resume: ResumeData = {
    title: typeof resumeParsed.data.title === "string" ? resumeParsed.data.title : "个人简历",
    subtitle: typeof resumeParsed.data.subtitle === "string" ? resumeParsed.data.subtitle : undefined,
    updated: typeof resumeParsed.data.updated === "string" ? resumeParsed.data.updated : undefined,
    html: resumeHtml,
  };

  // 4. Posts
  const postsDir = path.join(contentDir, "posts");
  const postFiles = fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b, "zh-CN"));

  const seenSlugs = new Set<string>();
  const posts: Array<PostItem & { coverAssetPath?: string }> = [];

  for (const filename of postFiles) {
    const filePath = path.join(postsDir, filename);
    const raw = fs.readFileSync(filePath, "utf-8");
    const { data, content } = matter(raw);
    const fm = postFrontmatterSchema.parse(data);

    const normalizedSlug = fm.slug.toLowerCase();
    if (seenSlugs.has(normalizedSlug)) {
      throw new Error(`Duplicate post slug detected: "${fm.slug}" in ${filename}`);
    }
    seenSlugs.add(normalizedSlug);

    let coverAssetPath: string | undefined;
    if (fm.cover) {
      coverAssetPath = resolveLocalAsset(rootDir, filePath, fm.cover);
    }

    if (fm.draft) {
      continue;
    }

    const { html, toc } = await renderMarkdown(content);
    const { wordCount, readingMinutes } = countWordsAndReadingTime(content);
    const excerpt = makePlainExcerpt(content);

    posts.push({
      slug: fm.slug,
      title: fm.title,
      date: fm.date,
      updated: fm.updated,
      description: fm.description || excerpt.slice(0, 120),
      cover: coverAssetPath,
      coverAssetPath,
      categories: fm.categories,
      tags: fm.tags,
      draft: false,
      readingMinutes,
      wordCount,
      toc,
      html,
      excerpt,
    });
  }

  posts.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  // Categories & Tags aggregation
  const categoryCountMap = new Map<string, number>();
  const tagCountMap = new Map<string, number>();

  for (const post of posts) {
    for (const cat of post.categories) {
      categoryCountMap.set(cat, (categoryCountMap.get(cat) ?? 0) + 1);
    }
    for (const tag of post.tags) {
      tagCountMap.set(tag, (tagCountMap.get(tag) ?? 0) + 1);
    }
  }

  const categories: CategoryInfo[] = Object.entries(profile.categories).map(([key, meta]) => ({
    key,
    name: meta.name,
    description: meta.description,
    count: categoryCountMap.get(key) ?? 0,
  }));

  // Include any extra categories present in posts but not in profile.json
  for (const [key, count] of categoryCountMap.entries()) {
    if (!profile.categories[key]) {
      categories.push({ key, name: key, description: "", count });
    }
  }

  const tags: TagInfo[] = Array.from(tagCountMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-CN"));

  // 5. Projects
  const projectsDir = path.join(contentDir, "projects");
  const projectFiles = fs.existsSync(projectsDir)
    ? fs.readdirSync(projectsDir).filter((f) => f.endsWith(".md"))
    : [];

  const projects: Array<ProjectItem & { coverAssetPath?: string }> = [];
  for (const filename of projectFiles) {
    const filePath = path.join(projectsDir, filename);
    const { data, content } = matter(fs.readFileSync(filePath, "utf-8"));
    const fm = projectFrontmatterSchema.parse(data);
    if (fm.draft) continue;

    let coverAssetPath: string | undefined;
    if (fm.cover) {
      coverAssetPath = resolveLocalAsset(rootDir, filePath, fm.cover);
    }
    const { html } = await renderMarkdown(content);
    projects.push({
      slug: path.basename(filename, ".md"),
      title: fm.title,
      description: fm.description,
      status: fm.status,
      order: fm.order,
      tags: fm.tags,
      cover: coverAssetPath,
      coverAssetPath,
      links: fm.links,
      draft: false,
      html,
    });
  }
  projects.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "zh-CN"));

  // 6. Friends
  const friendsPath = path.join(contentDir, "friends.toml");
  const friends: FriendItem[] = fs.existsSync(friendsPath)
    ? friendsFileSchema.parse(parseToml(fs.readFileSync(friendsPath, "utf-8"))).friends
    : [];

  // 7. Search index
  const searchIndex: SearchDocument[] = posts.map((post) => ({
    slug: post.slug,
    title: post.title,
    description: post.description,
    date: post.date,
    categories: post.categories,
    tags: post.tags,
    excerpt: post.excerpt,
  }));

  // Ensure mdastToString is kept referenced if needed for future extensions
  void mdastToString;

  return {
    profile,
    avatarAssetPath,
    homeHtml,
    resume,
    posts,
    allPostFilesCount: postFiles.length,
    categories,
    tags,
    projects,
    friends,
    searchIndex,
  };
}
