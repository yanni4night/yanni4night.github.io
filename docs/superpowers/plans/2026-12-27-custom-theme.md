# 自研 Hexo 主题「晨雾光园」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 自研 `themes/yanni/` 单栏书页主题（亮纸 + 东方氛围图 + 极光动效），替换 NexT，URL 与内容不变、可一键回退。

**Architecture:** `themes/yanni/` 用 Nunjucks 模板 + 原生 CSS/JS；复用现有 `hexo-generator-*`（分页/归档/标签/分类/搜索数据）与 marked/highlight.js。`themes/<name>` 优先于 npm 主题，切 `theme: yanni` 生效、切回 `theme: next` 即回退。

**Tech Stack:** Hexo 8.1.2、Nunjucks、Stylus（可选，默认纯 CSS）、原生 JS（IntersectionObserver/pjax 最小实现）、highlight.js、agnes-image（出氛围图）。

**Spec:** `docs/superpowers/specs/2026-12-27-custom-theme-design.md`

## Global Constraints

- **URL 与 permalink 不变**：沿用 `:year/:month/:day/:title/`；构建产物页面路径与基线一致。
- **内容零改动**：`source/_posts/` 不动。
- **可回退**：保留 `_config.next.yml`（改名不删），`git tag baseline-next`；`theme: yanni` 出问题可切回 `next`。
- **复用插件**：`hexo-generator-index/archive/category/tag/searchdb`、`hexo-renderer-marked/stylus`；不新引入重依赖。
- **表现层验收**：视觉/模板任务以 `npm run build` + Chrome 截图 + 产物检查为验收；除搜索/分页逻辑外不强制单元测试（TDD 例外：主题表现层）。
- **无障碍/性能**：所有动效受 `prefers-reduced-motion` 关闭；图片懒加载；页面不可见时暂停 rAF/视差。
- **Token**：`--paper #FBF9F3`、`--paper-2 #F4F1E9`、`--ink #1F1C1A`、`--ink-soft #6B645C`、`--line #E6E1D6`、`--aurora: linear-gradient(120deg,#38BDF8,#A78BFA,#F472B6)`。
- **正文**：单栏宽 680–720px，行高 1.85，字号 16–17px，左对齐。

## Review Focus

- URL/permalinks 与基线逐页一致（回归时 diff `_site` 路径）。
- `search.json` 存在且被搜索 UI 正确读取。
- 分页/归档/标签/分类在 85 篇规模下计数与链接正确。
- 6 篇含原始 HTML 块的文章（`2014-09-07-es3-to-es5`、`2016-01-07-webcomponents`、`2023-01-14-how-sandbox-works` 等）样式不塌。
- 氛围图加载/预加载正常，全站固定 ≤ 6 张。
- `prefers-reduced-motion` 下无动画；右上角动效开关可切换并记忆。
- 移动端无横向滚动；首屏不被粒子/大图阻塞。

---

### Task 1: 基线 + 主题骨架

**Files:**

- Create: `themes/yanni/_config.yml`, `themes/yanni/layout/_layout.njk`, `themes/yanni/layout/index.njk`
- Modify: `_config.yml`（`theme: yanni`）、`.gitignore`（无需改）
- Tag: `baseline-next`（基线标签）

**Interfaces:**

- Produces: 可构建的最小主题；`_layout.njk` 暴露 `body` 变量；`index.njk` 输出首页。

- [ ] **Step 1: 打基线标签**

Run: `git tag baseline-next`
Expected: 成功；`git describe --tags` 可查。

- [ ] **Step 2: 建主题骨架**

`themes/yanni/_config.yml`（占位，后续任务填）；`layout/_layout.njk` 输出 `<!doctype html>` + `<html>` + `{{ body }}` + `</html>`；`layout/index.njk` 继承 `_layout` 并输出「Yanni stub」。

- [ ] **Step 3: 切换主题并构建**

`_config.yml` 第 102 行 `theme: next` → `theme: yanni`。
Run: `npm run build`
Expected: 通过；`_site/index.html` 含 stub 文案；`themes/yanni` 优先生效。

- [ ] **Step 4: Chrome 截图**

Run: `npm run server`，浏览器开 `/`
Expected: 页面渲染（极简单页），无报错；切回 `theme: next` 可正常（回退验证）。

- [ ] **Step 5: Commit**

```bash
git add themes/yanni _config.yml
git commit -m "feat(theme): add yanni theme skeleton"
```

---

### Task 2: 报头与页脚（_layout 结构）

**Files:**

- Create: `themes/yanni/layout/partials/header.njk`, `themes/yanni/layout/partials/footer.njk`
- Modify: `themes/yanni/layout/_layout.njk`
- Create: `themes/yanni/source/css/main.css`

**Interfaces:**

- Produces: `header.njk` 渲染站名 + 导航（归档/标签/分类）+ 搜索按钮；`footer.njk` 渲染作者/社交/版权。`_layout.njk` 用 `partial()` 引入二者。

- [ ] **Step 1: 写报头/页脚 partial 与布局**

`_layout.njk`：`<html>` 内 `<head>`（`charset`/`viewport`/title/`css('main.css')`/统计注入占位）+ `header` + `{{ body }}` + `footer` + `js` 占位。导航项硬编码锚点 `/archives/`、`/tags/`、`/categories/`。

- [ ] **Step 2: 基础样式**

`main.css` 写入 token（见 Global Constraints）与 reset；报头/页脚细线分区、纸底。

- [ ] **Step 3: 构建 + 截图**

Run: `npm run build`
Expected: 每页都有报头/页脚；站名在左、导航在右、细线分割。

- [ ] **Step 4: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): header and footer layout"
```

---

### Task 3: 首页（hero + 文章时间流 + 分页）

**Files:**

- Modify: `themes/yanni/layout/index.njk`

**Interfaces:**

- Consumes: `_layout`。
- Produces: 首页渲染 `site.posts` 分页列表。

- [ ] **Step 1: 首页模板**

hero 占位块（class `hero`，暂空图）+ 时间流：遍历 `page.posts`，输出标题（`url_for(post.path)`）、`post.date.format('YYYY-MM-DD')`、摘要（`post.excerpt` 或前 N 字）；用 `paginator` 生成分页（`/page/N/`）。

- [ ] **Step 2: 构建 + 验证分页**

Run: `npm run build`
Expected: `_site/index.html` 有文章列表；`_site/page/2/index.html` 存在；每页 10 篇（沿用 `per_page: 10`）。

- [ ] **Step 3: Chrome 截图首页 + 第 2 页**

Expected: 时间流正确、分页可点、URL 与基线一致。

- [ ] **Step 4: Commit**

```bash
git add themes/yanni/layout/index.njk themes/yanni/source/css/main.css
git commit -m "feat(theme): home index with timeline and pagination"
```

---

### Task 4: 文章页

**Files:**

- Create: `themes/yanni/layout/post.njk`

**Interfaces:**

- Consumes: `_layout`。
- Produces: 文章页渲染标题/日期/分类/标签/正文/上下篇。

- [ ] **Step 1: 文章模板**

标题 `post.title`（衬线）、meta（日期 `post.date`、分类 `post.categories`、标签 `post.tags`）、正文 `post.content`、上下篇 `post.prev`/`post.next`（`url_for`）、标签 chip（`/tags/#...` 或标签归档链接）。

- [ ] **Step 2: 构建 + 截图**

Run: `npm run build`
Expected: `_site/2026/12/03/2026-12-03-fde-ai/index.html` 存在，标题/日期/正文/标签渲染；URL 不变。

- [ ] **Step 3: Commit**

```bash
git add themes/yanni/layout/post.njk themes/yanni/source/css/main.css
git commit -m "feat(theme): post template"
```

---

### Task 5: 归档页

**Files:**

- Create: `themes/yanni/layout/archive.njk`

- [ ] **Step 1: 时间线模板**

遍历 `page.posts`，按 `post.date.format('YYYY')`/`MM` 分组输出（`archive` 页 Hexo 提供 `page.posts` 全量）。

- [ ] **Step 2: 构建 + 截图 `/archives/`**

Expected: 按年/月分组；计数与基线一致（84/85 篇）。

- [ ] **Step 3: Commit**

```bash
git add themes/yanni/layout/archive.njk
git commit -m "feat(theme): archive timeline"
```

---

### Task 6: 标签页 + 标签云

**Files:**

- Create: `themes/yanni/layout/tag.njk`

- [ ] **Step 1: 标签云模板**

用 `site.tags`（`tag.name`/`tag.posts.length`/`tag.path`）输出，字号按数量映射（沿用 `tagcloud.min/max` 思路）。

- [ ] **Step 2: 构建 + 截图 `/tags/`**

Expected: 47 个标签；链接到 `/tags/<name>/`。

- [ ] **Step 3: Commit**

```bash
git add themes/yanni/layout/tag.njk
git commit -m "feat(theme): tag cloud"
```

---

### Task 7: 分类页

**Files:**

- Create: `themes/yanni/layout/category.njk`

- [ ] **Step 1: 分类树模板**

用 `site.categories`（含父子：`category.name`/`category.parent`/`category.posts.length`/`category.path`）输出层级。

- [ ] **Step 2: 构建 + 截图 `/categories/`**

Expected: 17 个分类、层级正确；链接到 `/categories/<name>/`。

- [ ] **Step 3: Commit**

```bash
git add themes/yanni/layout/category.njk
git commit -m "feat(theme): category tree"
```

---

### Task 8: 视觉系统（晨雾光园）

**Files:**

- Modify: `themes/yanni/source/css/main.css`

- [ ] **Step 1: 写入 token 与排版**

`main.css` 顶部定义 `:root` 变量（见 Global Constraints）；标题衬线、正文 16–17px/1.85、左对齐、单栏 680–720px。

- [ ] **Step 2: 组件样式**

报头/页脚细线；文章卡片纸底；标签 chip（`line` 边、hover aurora）；链接 hover aurora；代码块 `paper-2` 底 + `line` 边；正文行宽。

- [ ] **Step 3: 构建 + 截图首页/文章/归档**

Expected: 亮纸 + 墨色 + 唯一 aurora 强调；阅读舒适。

- [ ] **Step 4: Commit**

```bash
git add themes/yanni/source/css/main.css
git commit -m "feat(theme): morning-garden visual system"
```

---

### Task 9: 氛围图（生成 + hero 组件）

**Files:**

- Create: `themes/yanni/source/images/hero-home.webp`, `hero-archive.webp`, `hero-tags.webp`, `hero-categories.webp`（≤ 6 张）
- Modify: `themes/yanni/layout/index.njk`/`archive.njk`/`tag.njk`/`category.njk`（hero 块）

**Interfaces:**

- Consumes: `agnes-image` skill。
- Produces: `hero` 组件 `<img class="hero-img" src="..." loading="eager" fetchpriority="high">`。

- [ ] **Step 1: 生成氛围图**

用 `agnes-image` 生成东方水彩/吉卜力感、无文字、留白的 4 张图（首页/归档/标签/分类），压缩 webp（≤ ~150KB），存入 `themes/yanni/source/images/`。

- [ ] **Step 2: 接入 hero**

各页面模板 hero 块引用对应图；首页 `fetchpriority=high`，其余懒加载。

- [ ] **Step 3: 构建 + 截图**

Expected: hero 图显示；体积 ≤ 150KB/张；无布局位移（固定宽高/宽高比）。

- [ ] **Step 4: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): ambient hero images"
```

---

### Task 10: 动效与交互

**Files:**

- Create: `themes/yanni/source/js/motion.js`
- Modify: `_layout.njk`、各页面（挂载点）

**Interfaces:**

- Produces: `Motion` 模块（`init()`）；全局 `window.__motionEnabled`；`data-motion` 标记可揭示元素。

- [ ] **Step 1: hero 光带**

CSS animated gradient（aurora）叠加在 hero；纯 CSS，`will-change: transform`。

- [ ] **Step 2: 鼠标视差**

`motion.js`：监听 mousemove（rAF 节流），hero 图层 `translate3d` 微移；`prefers-reduced-motion` 或宽度 < 768 时跳过。

- [ ] **Step 3: 滚动揭示**

IntersectionObserver：`.reveal` 元素进入视口加 `.is-visible`（淡入上移），只触发一次。

- [ ] **Step 4: 动效开关**

右上角按钮切换 `window.__motionEnabled`，写 `localStorage`；关闭时禁用光带/视差/揭示（CSS 类 `motion-off`）。

- [ ] **Step 5: 构建 + 截图/交互验证**

Run: `npm run build`
Expected：光带流动、视差生效、滚动揭示；开关可切换并记忆；`prefers-reduced-motion` 下全部静止。

- [ ] **Step 6: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): aurora motion and interaction"
```

---

### Task 11: 页面转场（pjax）

**Files:**

- Create: `themes/yanni/source/js/pjax.js`
- Modify: `_layout.njk`

- [ ] **Step 1: 最小 pjax**

拦截内部链接点击 → `fetch` 目标页 → 替换 `<title>` 与 `<main>` 内容 → `history.pushState` → 触发内容淡入；失败回退整页跳转；排除带 `target`/`download`/外域链接。

- [ ] **Step 2: 构建 + 交互验证**

Expected：点击列表/分页平滑切换；后退/前进正常；失败回退整页。

- [ ] **Step 3: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): pjax transitions"
```

---

### Task 12: 搜索 UI

**Files:**

- Create: `themes/yanni/source/js/search.js`, `themes/yanni/layout/partials/search.njk`

**Interfaces:**

- Consumes: `/search.json`（`hexo-generator-searchdb` 已配）。
- Produces: 报头搜索按钮 → 弹层；输入即时过滤，结果高亮关键词。

- [ ] **Step 1: 搜索数据检查**

Run: `npm run build && test -f _site/search.json && echo ok`
Expected: ok；JSON 含文章标题/路径/内容。

- [ ] **Step 2: 搜索 UI**

`search.js` 拉取 `search.json`，按标题/内容过滤，渲染结果列表（链接 `url`、标题、摘要，`<mark>` 高亮）；`Esc` 关闭。

- [ ] **Step 3: 构建 + 交互验证**

Expected：输入关键词出结果、可跳转、高亮；空状态友好。

- [ ] **Step 4: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): local search UI"
```

---

### Task 13: 第三方注入（评论 / 统计）

**Files:**

- Modify: `_layout.njk` 或 `themes/yanni/layout/partials/*.njk`、`themes/yanni/_config.yml`

- [ ] **Step 1: 统计**

注入 Google Analytics（`G-SVVTY641FP`）与百度统计（`102a03a6de835cd378834b32e2639fbe`）。

- [ ] **Step 2: 评论**

文章页注入 Disqus（shortname `yanni4night`），仅在 `post` 布局加载。

- [ ] **Step 3: 构建 + 验证**

Expected：统计脚本存在于页面；文章页 Disqus 容器存在；其他页不加载评论。

- [ ] **Step 4: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): analytics and comments"
```

---

### Task 14: 代码高亮 + 响应式 + 性能

**Files:**

- Modify: `themes/yanni/source/css/main.css`, `themes/yanni/source/js/motion.js`, 模板（图片属性）

- [ ] **Step 1: 高亮配色**

highlight.js 引入本地/CDN；配色基于 ink 系（`.hljs-*` 统一墨色/次墨，不刺眼）。

- [ ] **Step 2: 响应式**

≤768px：报头导航折叠为菜单、hero 高度自适应、正文 100% 宽、无横向滚动；≤991px 同。

- [ ] **Step 3: 性能**

图片 `loading="lazy"`（hero 除外）+ 宽高占位；`motion.js` 页面不可见时暂停 rAF；`preload` 首屏 hero。

- [ ] **Step 4: 构建 + 截图桌面/移动**

Expected：1440 与 390 两档无横向滚动；首屏不被阻塞；代码高亮墨色系。

- [ ] **Step 5: Commit**

```bash
git add themes/yanni
git commit -m "feat(theme): highlight, responsive and performance"
```

---

### Task 15: 回归与收尾

**Files:**

- Modify: `AGENTS.md`（主题说明）、`_config.next.yml`（保留但标注弃用）

- [ ] **Step 1: URL 与产物回归**

Run: `npm run build && npm test`
Expected：产物含 234 html + `search.json`；逐类页面路径与基线一致（抽 diff `_site` 路径清单对比 `baseline-next`）。

- [ ] **Step 2: Chrome 全量验收**

首页/文章/归档/标签/分类/搜索；1440 与 390；检查 §Review Focus 各项（reduced-motion、动效开关、6 篇 HTML 块文章、 hero 体积）。

- [ ] **Step 3: 回退验证**

临时 `theme: next` → `npm run build` 正常；改回 `theme: yanni`。

- [ ] **Step 4: 文档**

`AGENTS.md` 增补「主题：自研 `themes/yanni`」与回退方式；spec 状态改「已完成」。

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(theme): yanni theme verified and documented"
```

---

## 收尾（不在任务内）

- 全绿后按用户指示提交/推送。
- 保留 `baseline-next` tag 与 `_config.next.yml` 作为回退。
