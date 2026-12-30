# 芷夏的小站（3.0）

基于 `Bun + Vite + React + TypeScript + Tailwind CSS v4` 构建的静态预渲染个人网站。

---

## 本地运行与构建

```bash
bun install            # 安装依赖
bun run dev            # 启动本地开发服务器
bun run typecheck      # TypeScript 类型检查
bun test               # 运行内容与点云校验测试
bun run build          # 客户端构建 + 预渲染静态 HTML / RSS / Sitemap
bun run preview        # 本地预览构建产物
```

---

## 内容维护指南

所有内容与资源均集中在顶层 `content/` 目录，与网站源码完全解耦：

### 1. 添加文章

使用脚手架一键创建文章草稿（自动填入当前时间戳与 Frontmatter）：

```bash
bun run new_post "文章标题"
bun run new_post "文章标题" --slug custom-slug --categories tech,notes --tags Rust,随笔
```

- 文件生成在 `content/posts/`，默认 `draft: true`（不会公开显示）。
- 封面图片放入 `content/assets/posts/`，在 Frontmatter 中取消注释 `cover: ../assets/posts/图片名.jpg` 即可；支持 Shiki 代码高亮与 KaTeX 数学公式。
- 完成后将 `draft` 改为 `false` 即可发布。
- 常用分类 key：`tech`（技术）、`life`（生活）、`notes`（随笔）、`writing`（文字）；也可直接写自定义分类名。

### 2. 添加项目

使用脚手架一键创建项目卡片：

```bash
bun run new_project "项目名称"
bun run new_project "项目名称" --slug my-app --status 进行中 --tags Rust,React
```

- 文件生成在 `content/projects/`，默认 `draft: true`。
- 按需修改 `description`、`status`、`order`（数字越小越靠前）、`tags` 与 `links` 后，将 `draft` 改为 `false` 即可展示在 `/projects` 页面。

### 3. 添加友链

编辑 `content/friends.toml`，追加一个 `[[friends]]` 区块即可（也可由访客在 `/friends` 页面点击按钮直接提 PR）：

```toml
[[friends]]
title = "站点名称"
description = "一句简短、准确的站点介绍"
url = "https://example.com/"
avatar = "https://example.com/avatar.png" # 可选，省略时自动显示首字头像
```

### 4. 修改主页、个人资料与简历

- **主页右侧介绍**：直接编辑 `content/home.md`（标准 Markdown）。
- **个人简介、社交链接、站点名、评论服务与页脚**：编辑 `content/profile.json`（评论使用自托管 Artalk，默认指向 `https://at.hizhixia.site`，可通过 `VITE_ARTALK_SERVER` / `VITE_ARTALK_SITE` 覆盖）。
- **简历页（`/resume`）**：编辑 `content/resume.md`，页面内置打印样式可直接导出 PDF。
- **更换头像、图标与首页 Banner 轮廓**：替换 `content/assets/identity/avatar.jpg` 后，执行 `bun run banner:contour` 重新生成首页互动 Banner 点云，执行 `bun run icons:generate` 同步更新 Favicon 与 PWA 图标。

---

## 部署

推送代码至 `main` 分支后，GitHub Actions（`.github/workflows/deploy.yml`）会自动完成类型检查、测试、静态预渲染构建，并发布到 GitHub Pages（`public/CNAME` 绑定自定义域名）。
