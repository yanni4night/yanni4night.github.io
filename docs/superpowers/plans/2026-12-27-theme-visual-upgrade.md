# 主题视觉升级（东方书卷 · 活字感）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 NexT Muse 从默认模板感升级为「东方书卷 · 活字感」：宣纸底、墨色字、单一朱砂强调、衬线标题、收起动效，保留可折叠侧栏。

**Architecture:** 不动主题源码。`_config.next.yml` 调视觉开关（font / motion / text_align / reading_progress / codeblock / theme_color / sidebar / github_banner / avatar / bookmark），视觉细节走 `source/_data/styles.styl`（由 Hexo data processor 注入，不落 `public`）。每个任务 = 一个视觉区块，用 `npm run build` + Chrome 截图验收。

**Tech Stack:** Hexo 8.1.2、NexT 8.29.0（Muse）、Stylus、Chromium（OpenCode 浏览器）。

**Spec:** `docs/superpowers/specs/2026-12-27-theme-visual-design.md`

## Global Constraints

- 不修改 `node_modules/hexo-theme-next/` 与 `_config.next.yml` 的非视觉字段。
- 自定义样式只经 `source/_data/styles.styl` 注入（`custom_file_path` 指向它）。
- 唯一强调色：`--cinnabar: #9C2F26`；纸底 `--paper: #F5F3EE`；墨 `--ink: #1F1C1A`；次 `--ink-soft: #6B645C`；线 `--line: #E3DCCE`；卡片 `--paper-2: #FBF9F3`；代码底 `--code-bg: #F1ECE0`。
- 正文左对齐、行高 1.8、字号 16–17px；行宽 < 80 字符（覆写 `.main-inner` 约 720px）。
- 去掉全部入场动效；`prefers-reduced-motion` 下无动画。
- 响应式到 ≈390px；小桌面 992–1199px 侧栏沿用 NexT 默认（隐藏，点击展开）。
- 每个任务收尾必须：`npm run build` 通过 + Chrome 对应页截图目检通过。

## Review Focus

- 正文字号/行高被 NexT 断点覆盖（≥1200px 提到 18px、`body line-height: 2`）——必须覆写。
- 文章 meta 分隔符是 `|`，需改为克制的细线/空格，不可留默认竖线堆叠。
- 代码高亮（`codeblock.theme.light: default`）颜色硬编码，需逐选择器覆写为 `--code-bg`/`--ink`。
- 侧栏近黑 `#222` 抽屉必须改成纸底，否则与全站纸感冲突。
- 动效残留：`motion.enable: false` 之外，自定义 CSS 不得引入新的入场动画。
- 首页 `read_more_btn` 黑底按钮、分页、post-nav、搜索弹窗、`links-of-author` 随机彩色图标需一并收敛。
- `theme_color`/`.headband`/`.bookmark`/`.sidebar-toggle` 的深色残留需处理。

---

### Task 1: 自定义样式骨架与 token

**Files:**

- Create: `source/_data/styles.styl`
- Modify: `docs` 无

**Interfaces:**

- Produces: CSS 自定义属性 `--paper` `--paper-2` `--ink` `--ink-soft` `--cinnabar` `--line` `--code-bg`（供后续所有任务引用）。

- [ ] **Step 1: 建 `source/_data/styles.styl`，写入 token 与全局基底**

```stylus
// 东方书卷 · 活字感 — design tokens（见 spec §5）
:root {
  --paper: #F5F3EE;
  --paper-2: #FBF9F3;
  --ink: #1F1C1A;
  --ink-soft: #6B645C;
  --cinnabar: #9C2F26;
  --line: #E3DCCE;
  --code-bg: #F1ECE0;
}

body {
  background-color: var(--paper);
  color: var(--ink);
  line-height: 1.8;
}
```

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: 通过；产物 `_site/css/main.css` 含 `--paper: #F5F3EE`。

- [ ] **Step 3: Chrome 截图首页**

Run: 启动 `npm run server`，浏览器开 `http://localhost:4000/`
Expected: 页面底色为宣纸色（非纯白），无报错。

- [ ] **Step 4: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): add Eastern-book custom style tokens"
```

---

### Task 2: 主题配置层调整

**Files:**

- Modify: `_config.next.yml`

**Interfaces:**

- Consumes: Task 1 的 token 概念。
- Produces: 无 JS 接口；后续 CSS 依赖这些配置值。

- [ ] **Step 1: 修改视觉字段**

- `custom_file_path.style: source/_data/styles.styl`
- `motion.enable: false`
- `text_align.desktop: left`、`text_align.mobile: left`
- `reading_progress.color: '#9C2F26'`
- `codeblock.copy_button.enable: false`
- `theme_color.light: '#F5F3EE'`、`theme_color.dark: '#F5F3EE'`
- `github_banner.enable: false`
- `avatar.rotated: false`
- `bookmark.enable: false`
- `sidebar.width_expanded: 280`
- `font.enable: true`，且：
  - `global.family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', sans-serif`，`global.external: false`
  - `title.family: 'Noto Serif SC', 'Songti SC', 'SimSun', serif`，`title.external: false`
  - `headings.family: 'Noto Serif SC', 'Songti SC', 'SimSun', serif`，`headings.external: false`
  - `posts.family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif`，`posts.external: false`
  - `codes.family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`，`codes.external: false`

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: 通过；标题渲染为衬线、正文无衬线；无入场动画类。

- [ ] **Step 3: Chrome 截图首页 + 文章页**

Expected: 标题为衬线；正文字体无衬线；亮绿进度条变朱砂；页面无 fadeIn。

- [ ] **Step 4: Commit**

```bash
git add _config.next.yml
git commit -m "feat(theme): set Eastern-book typography, motion and color config"
```

---

### Task 3: 页头、站名与导航

**Files:**

- Modify: `source/_data/styles.styl`

**Interfaces:** Consumes Task 1 token、Task 2 字体。

- [ ] **Step 1: 覆写页头**

- `.brand`：背景改为 `transparent`（去 Muse 黑底）；`.site-title` 颜色 `var(--ink)`、衬线、字号分级；`.site-subtitle`（「夜莺」）用 `var(--ink-soft)` 小字。
- `.menu`：文字链接，颜色 `var(--ink)`，hover `var(--cinnabar)`；去掉 badge 底色块（`.menu-item-badge` 背景改 `transparent` 或 `var(--paper-2)` + `var(--line)` 边）。
- 顶部 `.headband`：背景改 `var(--cinnabar)` 或 `display:none`（二选一，推荐朱砂 3px）。

- [ ] **Step 2: 构建 + 截图首页**

Expected: 站名左对齐衬线墨色，无黑底白字块；导航 hover 变朱砂；无彩色噪点。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): restyle masthead and navigation"
```

---

### Task 4: 文章页排版

**Files:**

- Modify: `source/_data/styles.styl`

**Interfaces:** Consumes token。

- [ ] **Step 1: 覆写文章标题 / meta / 正文 / 引文**

- `.post-title`：左对齐、衬线、`var(--ink)`；去掉居中。
- `.post-meta`：`var(--ink-soft)` 小字；`.post-meta-item + .post-meta-item::before` 的 `content: '|'` 改为 `content: ''` 并用 `margin` 分隔（或用极细 `--line` 竖线）。
- `.post-body`：左对齐（`text-align: left`），`font-size: 1rem`（16px），`line-height: 1.8`；≥1200px 断点处同样覆写回 16px。
- `.main-inner`：最大宽 `720px`。
- 链接：`var(--ink)`，hover `var(--cinnabar)` + 细下划线。
- 引文 `blockquote`：左侧 2px `var(--cinnabar)` 竖线 + 衬线；去掉花括号式大引号。

- [ ] **Step 2: 构建 + 截图文章页（FDE 一文）**

Expected: 标题左对齐衬线；正文 16px/1.8 左对齐；行宽不超 ~80 字符；meta 无竖线堆叠；引文竖线。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): Eastern-book article typography"
```

---

### Task 5: 代码块与内容组件

**Files:**

- Modify: `source/_data/styles.styl`

- [ ] **Step 1: 覆写代码块 / 表格 / note / tabs**

- 代码块：底 `var(--code-bg)`、边框 `1px solid var(--line)`、圆角 ≤4px、等宽字体；hljs 关键字/字符串/注释等覆写为墨色系（不用默认彩色高亮），行号弱化。
- `table`：细线边框 `var(--line)`，表头 `var(--paper-2)`。
- note（`.post-body .note`）：底 `var(--paper-2)`、左边框 `--line` 或极浅朱砂；去花哨渐变。
- tabs（`.post-body .tabs`）：标签用 `--line` 边、hover 朱砂。

- [ ] **Step 2: 构建 + 截图一篇含代码的文章**

Expected: 代码块浅底细边、等宽、不彩；表格细线；note 克制。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): restyle code blocks, tables, notes and tabs"
```

---

### Task 6: 列表、标签与元组件

**Files:**

- Modify: `source/_data/styles.styl`

- [ ] **Step 1: 覆写**

- 标签/分类（`.tag-link`, `.category-link`, `.post-tag`, `.post-category`）：`1px solid var(--line)`、`var(--ink-soft)` 字、hover 变 `--cinnabar` 边+字；去底色块。
- 分页（`.pagination`）：文字链接，hover 朱砂；去黑底。
- `.post-nav`：细线分隔，文字链接。
- 搜索弹窗（`.search-popup`, `.search-input`）：底 `var(--paper-2)`、`--line` 边、等宽输入。
- `.links-of-author a::before`：去掉随机彩色，统一 `var(--ink-soft)`，hover 朱砂。
- 首页 `read_more_btn`（`.btn`）：去掉黑底，改 `1px solid var(--line)` + `var(--ink)`，hover 朱砂。

- [ ] **Step 2: 构建 + 截图首页/标签页/分类页**

Expected: 无黑底按钮、无彩色图标噪点；chip 细线风。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): restyle tags, pagination, search and home cards"
```

---

### Task 7: 侧栏（宣纸底 + 收窄 + 折叠）

**Files:**

- Modify: `source/_data/styles.styl`

- [ ] **Step 1: 覆写侧栏**

- `.sidebar` / `.sidebar-inner`：背景 `var(--paper)`（去 `#222`）；文字 `var(--ink)`，次要 `var(--ink-soft)`；分割线 `var(--line)`。
- `.sidebar .site-title`、`.sidebar .author-info`：墨色/次墨。
- `.sidebar-toggle`：去黑方块，改 `var(--line)` 边 + `var(--ink)` 图标。
- `.links-of-author` 图标统一 `--ink-soft`。
- 保持 NexT 折叠行为（不写死始终展开）。

- [ ] **Step 2: 构建 + 截图桌面（≥1200 展开）与移动（≈390 折叠）**

Expected: 侧栏与正文同为宣纸底；折叠/展开正常；无黑色残留。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): unify sidebar to paper palette"
```

---

### Task 8: 页脚与全局残留

**Files:**

- Modify: `source/_data/styles.styl`

- [ ] **Step 1: 覆写页脚 / 回顶部 / bookmark**

- `.footer`：底 `var(--paper)`、顶边 `1px solid var(--line)`；文字 `var(--ink-soft)`；去掉 heart 红（`.footer .fa-heart` 色改 `--ink-soft` 或跟随）。
- `.back-to-top`：细线圆钮，`var(--line)` 边 + `var(--ink)` 图标，hover 朱砂。
- `.bookmark`（若 DOM 存在）：改 `--ink-soft`，去重色。
- `.post-body .note` 之外的全局分割线统一 `--line`。

- [ ] **Step 2: 构建 + 截图页脚与回顶部 hover**

Expected: 无红色 heart、无黑底回顶、无彩色残留。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): quiet footer and floating controls"
```

---

### Task 9: 响应式与 reduced-motion

**Files:**

- Modify: `source/_data/styles.styl`

- [ ] **Step 1: 补响应式与动效兜底**

- 在 ≤768px / ≤991px 断点：`.main-inner` 宽度自适应；侧栏折叠沿用 NexT；正文字号不低于 16px。
- 加：

```stylus
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

- [ ] **Step 2: 构建 + 截图移动首页/文章页**

Expected: 无横向滚动；移动侧栏默认折叠；reduced-motion 下无动画。

- [ ] **Step 3: Commit**

```bash
git add source/_data/styles.styl
git commit -m "feat(theme): responsive polish and reduced-motion"
```

---

### Task 10: Chrome 全量验收 + 构建测试

**Files:** 无新增（可能微调 `styles.styl`）。

- [ ] **Step 1: 全量截图清单**

用 Chrome 逐页截图：首页、文章页（FDE）、归档、标签、分类、搜索触发、关于/404（若有）；桌面 1440 与移动 390 两档。

- [ ] **Step 2: 对照 Spec §8 清单核对**

- [ ] 无「居中标题 + 两端对齐 + 亮绿进度条 + 全套 fadeIn」；
- [ ] 全页唯一强调色为朱砂；
- [ ] 侧栏可折叠、移动默认折叠；
- [ ] 行宽/行距舒适；
- [ ] 控制台无 error。

- [ ] **Step 3: 构建与测试**

Run: `npm run build && npm run lint && npm test`
Expected: 全部通过。

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(theme): Eastern-book visual upgrade verified in Chrome"
```

---

## 收尾（不在任务内）

- 全绿后提交并推送（沿用「只提交、不推送」或按用户指示推送）。
- 更新设计文档状态为「已完成」。
