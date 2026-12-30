import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { loadAllContent } from "../scripts/content-loader";

const rootDir = process.cwd();

describe("site content pipeline", () => {
  test("loads and validates all published posts, profile, home, and resume", async () => {
    const content = await loadAllContent(rootDir);

    expect(content.profile.siteName).toBe("芷夏的小站");
    expect(content.profile.author.name).toBe("Clara Lau");
    expect(content.posts.length).toBeGreaterThanOrEqual(20);
    expect(content.homeHtml.length).toBeGreaterThan(50);
    expect(content.resume.html.length).toBeGreaterThan(50);

    // Posts are sorted newest-first and exclude drafts
    for (let i = 0; i < content.posts.length; i++) {
      expect(content.posts[i].draft).toBe(false);
      if (i > 0) {
        expect(Date.parse(content.posts[i - 1].date)).toBeGreaterThanOrEqual(
          Date.parse(content.posts[i].date),
        );
      }
    }

    // Slugs are unique
    const slugs = new Set(content.posts.map((p) => p.slug.toLowerCase()));
    expect(slugs.size).toBe(content.posts.length);

    // KaTeX and Shiki output exist in posts with math/code
    const hasKatex = content.posts.some((p) => p.html.includes("katex"));
    const hasShiki = content.posts.some((p) => p.html.includes("shiki"));
    expect(hasKatex).toBe(true);
    expect(hasShiki).toBe(true);
  });

  test("banner contour point cloud exists with dual-tone anchors", () => {
    const contourPath = path.join(rootDir, "src/generated/banner-contour.json");
    expect(fs.existsSync(contourPath)).toBe(true);
    const data = JSON.parse(fs.readFileSync(contourPath, "utf-8")) as {
      points: Array<[number, number, number, number]>;
    };
    expect(data.points.length).toBeGreaterThan(500);
    const hasInk = data.points.some(([, , tone]) => tone === 0);
    const hasOrange = data.points.some(([, , tone]) => tone === 1);
    const hasBlush = data.points.some(([, , tone]) => tone === 2);
    expect(hasInk).toBe(true);
    expect(hasOrange).toBe(true);
    expect(hasBlush).toBe(true);
  });
});
