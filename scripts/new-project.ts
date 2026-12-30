import fs from "node:fs";
import path from "node:path";

const PROJECTS_DIR = path.resolve(process.cwd(), "content/projects");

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
  let status = "进行中";
  let tags: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--slug" && argv[i + 1]) {
      slug = argv[++i];
    } else if ((arg === "--status" || arg === "-s") && argv[i + 1]) {
      status = argv[++i].trim();
    } else if ((arg === "--tags" || arg === "-t") && argv[i + 1]) {
      tags = parseList(argv[++i]);
    } else if (!arg.startsWith("-") && !title) {
      title = arg.trim();
    }
  }

  return { title, slug, status, tags };
}

function getNextOrder(): number {
  if (!fs.existsSync(PROJECTS_DIR)) return 1;
  const files = fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  return files.length + 1;
}

function main() {
  const { title, slug: rawSlug, status, tags } = parseArgs(process.argv.slice(2));

  if (!title) {
    console.error(
      '用法: bun run new_project "项目名称" [--slug my-project] [--status 进行中] [--tags Rust,React]',
    );
    process.exit(1);
  }

  const slug = sanitizeName(rawSlug || title);
  if (!slug) {
    console.error("错误: 无法生成有效的文件名，请通过 --slug 指定。");
    process.exit(1);
  }

  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  const filePath = path.join(PROJECTS_DIR, `${slug}.md`);
  if (fs.existsSync(filePath)) {
    console.error(`错误: 文件已存在 -> ${path.relative(process.cwd(), filePath)}`);
    process.exit(1);
  }

  const order = getNextOrder();
  const content = `---
title: ${JSON.stringify(title)}
description: "一句话介绍这个项目。"
status: ${JSON.stringify(status)}
order: ${order}
tags: ${JSON.stringify(tags)}
links:
  - label: "GitHub"
    href: "https://github.com/zxzxovo"
draft: true
---

在这里补充项目背景与细节说明。
`;

  fs.writeFileSync(filePath, content, "utf-8");
  console.log(`已创建项目草稿: ${path.relative(process.cwd(), filePath)}`);
  console.log("提示: 填写简介与链接后，将 draft 改为 false 即可在项目页显示。");
}

main();
