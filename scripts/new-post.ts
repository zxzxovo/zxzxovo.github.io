import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const POSTS_DIR = path.resolve(process.cwd(), "content/posts");

function formatLocalIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const absMin = Math.abs(offsetMin);
  const offH = pad(Math.floor(absMin / 60));
  const offM = pad(absMin % 60);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${offH}:${offM}`;
}

function sanitizeName(input: string): string {
  return input
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseList(value?: string): string[] {
  if (!value) return [];
  return value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseArgs(argv: string[]) {
  let title = "";
  let slug = "";
  let categories: string[] = [];
  let tags: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--slug" && argv[i + 1]) {
      slug = argv[++i];
    } else if ((arg === "--categories" || arg === "-c") && argv[i + 1]) {
      categories = parseList(argv[++i]);
    } else if ((arg === "--tags" || arg === "-t") && argv[i + 1]) {
      tags = parseList(argv[++i]);
    } else if (!arg.startsWith("-") && !title) {
      title = arg.trim();
    }
  }

  return { title, slug, categories, tags };
}

function collectExistingSlugs(): Set<string> {
  const slugs = new Set<string>();
  if (!fs.existsSync(POSTS_DIR)) return slugs;
  for (const file of fs.readdirSync(POSTS_DIR)) {
    if (!file.endsWith(".md")) continue;
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf-8");
    const { data } = matter(raw);
    if (typeof data.slug === "string") {
      slugs.add(data.slug.toLowerCase());
    }
  }
  return slugs;
}

function main() {
  const { title, slug: rawSlug, categories, tags } = parseArgs(process.argv.slice(2));

  if (!title) {
    console.error(
      '用法: bun run new_post "文章标题" [--slug custom-slug] [--categories tech,notes] [--tags Rust,笔记]',
    );
    process.exit(1);
  }

  const slug = sanitizeName(rawSlug || title);
  if (!slug) {
    console.error("错误: 无法生成有效的文件名或 slug，请通过 --slug 指定。");
    process.exit(1);
  }

  const existingSlugs = collectExistingSlugs();
  if (existingSlugs.has(slug.toLowerCase())) {
    console.error(`错误: slug "${slug}" 已存在，请更换其他 slug。`);
    process.exit(1);
  }

  fs.mkdirSync(POSTS_DIR, { recursive: true });
  const filePath = path.join(POSTS_DIR, `${slug}.md`);
  if (fs.existsSync(filePath)) {
    console.error(`错误: 文件已存在 -> ${path.relative(process.cwd(), filePath)}`);
    process.exit(1);
  }

  const nowIso = formatLocalIso(new Date());
  const catList = categories.length > 0 ? categories : ["notes"];
  const tagList = tags;

  const content = `---
title: ${JSON.stringify(title)}
slug: ${JSON.stringify(slug)}
date: ${JSON.stringify(nowIso)}
description: ""
# cover: ../assets/posts/${slug}.jpg
categories: ${JSON.stringify(catList)}
tags: ${JSON.stringify(tagList)}
draft: true
---

在这里开始正文内容。
`;

  fs.writeFileSync(filePath, content, "utf-8");
  console.log(`已创建文章草稿: ${path.relative(process.cwd(), filePath)}`);
  console.log("提示: 写完后将 frontmatter 中的 draft 改为 false 即可发布。");
}

main();
