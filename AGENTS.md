# AGENTS.md

This is a Hexo static blog site for Yanni4night, deployed to GitHub Pages.

> Cross-agent project guide. This file merges the former `CLAUDE.md` and is read by Claude Code, OpenCode, Codex, Gemini CLI, Cursor, Windsurf, Cline/Roo, Goose and other agents.

## Key Commands

| Command            | Purpose                               |
| ------------------ | ------------------------------------- |
| `npm run build`    | Build static site into `_site/`       |
| `npm run server`   | Start local dev server (hot reload)   |
| `npm run clean`    | Remove generated files (`_site/`)     |
| `npm test`         | Run smoke test (builds then verifies) |
| `npm run lint`     | ESLint + Prettier check               |
| `npm run lint:fix` | Auto-fix lint and formatting          |

## Architecture

- **SSG:** Hexo 7.x with NexT theme (scheme: Muse)
- **Config split:** `_config.yml` (Hexo site config) and `_config.next.yml` (theme config). The theme config is large and auto-generated — avoid modifying it unless you understand NexT theme internals.
- **Content:** All posts live in `source/_posts/`, named `YYYY-MM-DD-slug.md`. Images go in `source/images/`.
- **Scaffolds:** `scaffolds/post.md` is the template for new posts (`hexo new post "title"`).
- **Theme:** self-built `themes/yanni` (Nunjucks + native CSS/JS, 晨雾光园风格). NexT is retired but `_config.next.yml` is kept for rollback (`theme: next`).
- **Build output:** `_site/` — never edit this directory directly.
- **Language:** zh-CN (Chinese), timezone Asia/Shanghai.

## Post Frontmatter

```yaml
---
title: { { title } }
date: { { date } }
tags:
---
```

To create a new post: `npx hexo new post "your-title"` — this generates `source/_posts/YYYY-MM-DD-your-title.md` using the scaffold.

## Skills

Skills are authored once in `skills/<name>/SKILL.md` and exposed to every agent through symlinks:

| Agent                               | Skill directory     |
| ----------------------------------- | ------------------- |
| Agent Skills 标准（多数现代 agent） | `.agents/skills/`   |
| Claude Code                         | `.claude/skills/`   |
| OpenCode（原生，可选）              | `.opencode/skills/` |

默认只铺开 `.agents/skills` 与 `.claude/skills`：前者是跨 agent 的 Agent Skills 开放标准，后者兼容 Claude Code；OpenCode 两者都读（并原生支持 `.opencode/skills`）。若你的 agent 需要别的目录，把它加进 `bin/lib/skills.sh` 的 `AGENTS` 再跑一次即可。

Available skills:

- `new-post` — interactive wizard to create a new blog post.
- `agnes-image` — generate images with the Agnes image model.
- `agnes-video` — generate videos with the Agnes video model.

After cloning or pulling, run `bash bin/sync-skills.sh` to (re)create the symlinks. `bash bin/check-skills.sh` validates them.

## Environment

- `AGNES_API_KEY` is required by the Agnes skills. Configure it per agent (for example the OpenCode `settings.json` `env` block or your shell profile). Never commit it or echo it.

## CI/CD

- **Deploy:** Push to `master` triggers GitHub Actions to build and deploy to GitHub Pages. This is the only deployment path. Managed by `.github/workflows/deploy.yml`.
- **PR CI:** Pull requests to `master` run lint and test. Managed by `.github/workflows/ci.yml`.
- **Dependabot:** Daily minor/patch updates (`.github/dependabot.yml`).

## Code Style

- **Prettier:** No semicolons, single quotes, trailing commas, 100 char width, 2-space indentation.
- **ESLint:** Flat config (`eslint.config.mjs`), recommended rules + Prettier integration.
- Both linters ignore `node_modules/`, `_site/`, `public/`, `.deploy*/`.

## Constraints

- Do not edit files inside `_site/` — it's build output that gets regenerated.
- The `_config.next.yml` theme config is managed by the NexT theme. Be cautious when modifying it.
- `_config.yml` has `skip_render` for specific posts — check before changing rendering behavior.
- Content is in Chinese (zh-CN); respect the language when editing posts or UI text.
- The site URL is `https://yanni4night.github.io` — links should use this as base.
- **After renaming a post file or editing the `date` in a post's frontmatter, stop the dev server before cleaning.** Hexo's incremental cache (`db.json`) keeps the old slug/date as a phantom post, which duplicates on `/archives/` and category/tag listings. The running `npm run server` process holds the old Post list in memory and will immediately rewrite the cleaned `db.json` if left running. Sequence: stop the server (kill the `hexo` process on port 4000) → `npm run clean` → restart `npm run server` (or `npm run build`).
