# 自行实现 Hexo 主题、摆脱 NexT 的可行性评估

- **评估对象**：`yanni4night.github.io`（Hexo 8.1.2 + hexo-theme-next 8.29.0，scheme Muse，85 篇中文文章：技术 + 读书笔记）
- **评估日期**：2026-12-27
- **结论**：**有条件可行**（前提与最小可行第一步见 §6）

---

## 0. 结论速览

1. **技术上可行，且门槛不高。** Hexo 8 的主题机制就是「一个目录 + 若干 `layout/` 模板 + `source/` 静态资源」，官方明确「一个主题至少只需 `index` 模板」（<https://hexo.io/docs/templates>）。Hexo 8 内置 Nunjucks 引擎，无需额外渲染器。
2. **本站内容层与 NexT 几乎零耦合。** 85 篇文章 frontmatter 只有 `layout / title / date / categories / tags`；全文 `{% ... %}` 标签插件出现次数为 **0**（`grep -rn '{%' source/_posts` 无命中）。NexT 在 `scripts/tags/index.js` 注册的 20 个标签（note / tabs / label / btn / grouppicture / mermaid / pdf / video / caniuse…）**一个都没被使用**。正文不需要任何改写。
3. **插件层基本「白送」。** 分页、归档、标签页、分类页、标签索引页、本地搜索数据（`search.json`）、代码高亮、TOC 数据、OG/meta 全部由 Hexo 核心或 `hexo-generator-*` 插件提供，与主题无关。真正要自己写的只有：**搜索交互 UI、评论/统计注入、阅读进度/回顶/书签/深色模式/pjax 等交互 JS，以及全部 CSS**。
4. **工作量粗估 12–18 人日**（含迁移与回归），MVP（能跑、能看、URL 不变）约 **5–8 人日**。最大难点是视觉/响应式重写，不是模板逻辑。
5. **最大隐性成本**：`source/css/custom.css` 有 **427 行**，全部是针对 NexT DOM 类名的覆盖（`.main-inner` / `.post-block` / `.sidebar` / `.site-overview`…）。换主题后这些选择器**全部失效**，需要按新 DOM 重写（设计 token 可复用）。这反过来也说明：继续给 NexT 打补丁的边际成本可能已高于重写。

---

## 1. Hexo 8 主题机制

### 1.1 主题发现与目录结构

官方定义的主题结构（<https://hexo.io/docs/themes>）：

```
themes/<name>/
├── _config.yml     # 主题配置
├── languages/      # i18n
├── layout/         # 模板（必需）
├── scripts/        # 初始化时自动加载的 JS
└── source/         # 静态资源（CSS/JS/图片）
```

- `source/` 中**隐藏文件**与 **`_` 前缀**文件/目录会被忽略；可渲染文件输出到 `public`，不可渲染文件直接拷贝（<https://hexo.io/docs/themes>）。
- **主题查找顺序**：`themes/<name>` **优先于** `node_modules/hexo-theme-<name>`。
  源码：`node_modules/hexo/dist/hexo/load_config.js:55-68`
  ```js
  const themeDirFromThemes = join(baseDir, 'themes', theme) + sep // 优先
  const themeDirFromNodeModules = join(ctx.plugin_dir, 'hexo-theme-' + theme) + sep
  ```
  → 这意味着**本地新建 `themes/<name>/` 即可覆盖 npm 主题**，是天然的可回退设计。
- `theme: false` 可完全禁用主题（<https://hexo.io/docs/configuration#Extensions>）。

### 1.2 模板引擎

- Hexo 8 **内置 Nunjucks**：`nunjucks ^3.2.4` 是 `hexo` 的直接依赖；渲染器在 `node_modules/hexo/dist/plugins/renderer/index.js:14-15` 注册 `.njk` / `.j2`：
  ```js
  renderer.register('njk', 'html', nunjucks, true)
  renderer.register('j2', 'html', nunjucks, true)
  ```
- Hexo 按**模板文件扩展名**选择引擎；EJS / Pug 需另装 renderer（<https://hexo.io/docs/themes>）。
- NexT 全部模板都是 `.njk`。本站虽装了 `hexo-renderer-ejs`，但 `find source node_modules/hexo-theme-next -name '*.ejs'` **无任何命中**，属冗余依赖。

### 1.3 模板、布局与回退

官方页面 → 模板映射与回退（<https://hexo.io/docs/templates>）：

| 模板       | 页面     | 回退      |
| ---------- | -------- | --------- |
| `index`    | 首页     | —         |
| `post`     | 文章     | `index`   |
| `page`     | 独立页   | `index`   |
| `archive`  | 归档     | `index`   |
| `category` | 分类归档 | `archive` |
| `tag`      | 标签归档 | `archive` |

其它要点（同上文档）：

- `layout` 模板用于共享页头/页脚结构，模板内必须有 `body` 变量承接子模板内容；
- 可用 front-matter 的 `layout:` 指定或覆盖，`layout: false` 关闭布局，支持嵌套；
- `partial(layout, locals, options)` 复用片段，`fragment_cache(id, fn)` / `partial(..., {cache:true})` 做片段缓存。

### 1.4 配置合并：`theme_config` 与 `_config.[theme].yml`

官方规则（<https://hexo.io/docs/configuration#Alternate-Theme-Config>），优先级从低到高：

1. 主题目录下的 `themes/<name>/_config.yml`（最低）；
2. 站点根的 `_config.[theme].yml`（Hexo 5.0.0+）；
3. 站点 `_config.yml` 里的 `theme_config`（最高）。

源码：`node_modules/hexo/dist/hexo/load_theme_config.js:35-40`（读取 `_config.[theme].yml` 并与 `theme_config` 合并）与 `node_modules/hexo/dist/hexo/index.js:70-73`（`deepMerge(ctx.theme.config, ctx.config.theme_config)`）。

> **本站已经铺好路**：站点根目录的 `_config.next.yml`（90 个顶层键）正是「`_config.[theme].yml`」机制，`theme: next` 时自动生效。换主题时把它改名为 `_config.<新主题名>.yml`（或把键并入 `theme_config`）即可，无需改动 85 篇文章与站点 `_config.yml`。

### 1.5 变量与生成器

官方变量表（<https://hexo.io/docs/variables>）：

- **全局**：`site` / `page` / `config` / `theme` / `path` / `url` / `env`；
- **站点**：`site.posts` / `site.pages` / `site.categories` / `site.tags`（均为 Query 对象）；
- **首页/列表**：`page.per_page` / `page.total` / `page.current` / `page.current_url` / `page.posts` / `page.prev` / `page.next` / `page.prev_link` / `page.next_link`；
- **归档**：`page.archive` / `page.year` / `page.month`；**分类**：`page.category`；**标签**：`page.tag`；
- **文章**：`page.title` / `date` / `updated` / `content` / `excerpt` / `path` / `permalink` / `prev` / `next` / `categories` / `tags`。

生成器决定「页面是否存在」，与主题无关：

| 生成器                    | 布局回退                                              | 源码                                                       |
| ------------------------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| `hexo-generator-index`    | `['index','archive']`，`format: <pagination_dir>/%d/` | `node_modules/hexo-generator-index/lib/generator.js:14-18` |
| `hexo-generator-archive`  | `['archive','index']`，支持年/月/日                   | `hexo-generator-archive/lib/generator.js:23-27`            |
| `hexo-generator-tag`      | `['tag','archive','index']`，可生成 `/tags/` 索引页   | `hexo-generator-tag/lib/generator.js:17-21,38`             |
| `hexo-generator-category` | `['category','archive','index']`                      | `hexo-generator-category/lib/generator.js:15-19`           |
| 文章 prev/next            | 由核心生成器写入                                      | `node_modules/hexo/dist/plugins/generator/post.js:12-19`   |

分页逻辑由 `hexo-pagination` 提供（`node_modules/hexo-pagination/lib/pagination.js:5-66`），返回 `{path, layout, data}`，`data` 里带 `base/total/current/current_url/posts/prev/prev_link/next/next_link`。

### 1.6 注入机制：Hexo injector 与 NexT `theme_inject` 是两套东西

**（1）Hexo 核心 injector**（<https://hexo.io/api/injector>）：

```js
hexo.extend.injector.register(entry, value, to)
// entry: head_begin | head_end | body_begin | body_end
// to:    default | home | post | page | archive | category | tag | <自定义 layout>
```

在 `after_render:html` 过滤器**之前**执行，可注入静态片段或返回字符串的函数。适合放统计 snippet、自定义 CSS/JS。

**（2）NexT 私有的 `theme_inject` 过滤器**：

- 注册：`node_modules/hexo-theme-next/scripts/filters/default-injects.js:7`（`hexo.extend.filter.register('theme_inject', ...)`）；
- 执行：`scripts/events/lib/injects.js:56-58`（`hexo.execFilterSync('theme_inject', injects)`）；
- 注入点：`scripts/events/lib/utils.js:66-83` —— 9 个视图点（`head / header / sidebar / postMeta / postBodyStart / postBodyEnd / footer / bodyEnd / comment`）+ 3 个样式点（`variable / mixin / style`）；
- 本站用到的 `custom_file_path.head`（`_config.next.yml:11-12`）就是经由此机制，把 `source/_data/head.njk` 注入到 `<head>`。

> 换主题后 **`theme_inject` 不复存在**，需要改用 Hexo injector 或直接在自研模板里写死。

### 1.7 `source/_data`

官方数据文件机制（<https://hexo.io/docs/data-files>）：`source/_data` 下的 YAML/JSON 会被加载进 `site.data`；源码 `node_modules/hexo/dist/plugins/processor/data.js`（pattern `_data/*path`）。

⚠️ 注意：**NexT 的 `custom_file_path` 并不走 `site.data`**，而是用 `fs.readFileSync` 直接读文件（`scripts/events/lib/injects.js` 的 `ViewInject.file`）。所以本站 `source/_data/head.njk` 换主题后**不会自动生效**，需要把内容迁到自研主题的 head 模板或改用 injector。

### 1.8 最小可用主题清单

**能出页面的最小集合**：

```
themes/<name>/
├── _config.yml          # 主题默认配置（可为空）
├── layout/
│   ├── _layout.njk      # 可选：<html>/<head>/<body> + {{ body }}
│   └── index.njk        # 必需（官方唯一硬性要求）
└── source/css/main.css  # 可选，但没它没法看
```

**覆盖本站全部页面类型的推荐集合**（约 15–20 个模板）：

```
themes/<name>/
├── _config.yml
├── languages/zh-CN.yml
├── layout/
│   ├── _layout.njk
│   ├── index.njk  post.njk  page.njk
│   ├── archive.njk  tag.njk  category.njk
│   └── _partials/  head.njk  header.njk  footer.njk  sidebar.njk
│                   pagination.njk  post-meta.njk  toc.njk
│                   comments.njk  search.njk  analytics.njk
├── source/css/main.css
├── source/js/main.js
└── scripts/index.js     # 可选：注册 helper / injector
```

---

## 2. 依赖解耦清单

### 2.1 功能 → 依赖来源 → 自研成本

| 功能                                      | 当前由谁提供                                                                                           | 换主题后是否保留         | 自研成本                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------ | ---------------------------------------- |
| 首页 + 分页                               | `hexo-generator-index` + `hexo-pagination`（配置在站点 `_config.yml`：`index_generator.per_page: 10`） | ✅ 生成与 URL 保留       | 低：遍历 `page.posts` + `paginator()`    |
| 文章页                                    | Hexo 核心生成器 `dist/plugins/generator/post.js`                                                       | ⚠️ 生成保留，模板重写    | 中                                       |
| 归档页（年/月）                           | `hexo-generator-archive` + NexT `archive.njk` / `post-collapse.njk`                                    | ⚠️ 生成保留，模板重写    | 低                                       |
| 标签页 + 标签索引页 + 标签云              | `hexo-generator-tag` + NexT `tag.njk`；标签云用核心 `tagcloud()` helper                                | ✅ 生成/数据保留         | 低                                       |
| 分类页                                    | `hexo-generator-category` + NexT `category.njk`                                                        | ⚠️ 生成保留，模板重写    | 低                                       |
| 独立 page 页                              | Hexo 核心生成器（`dist/plugins/generator/page.js`）+ NexT `page.njk`                                   | ⚠️ 生成保留，模板重写    | 低                                       |
| 本地搜索**数据**                          | `hexo-generator-searchdb`（插件自带默认 `search.json`，`index.js:7-11`）                               | ✅ 保留                  | —                                        |
| 本地搜索**交互 UI**                       | NexT `_partials/search/index.njk` + `source/js/third-party/search/local-search.js`                     | ❌ 丢失                  | 中：自写弹层/加载/高亮（约 150 行 JS）   |
| 代码高亮                                  | Hexo 核心 `highlight.js` 过滤器（`dist/plugins/highlight/highlight.js`），配置在站点 `_config.yml`     | ✅ 保留                  | 低（复制按钮、行号样式自写）             |
| 目录 TOC                                  | 核心 `toc()` helper（`dist/plugins/helper/index.js:54`）                                               | ✅ 保留                  | 低（NexT 只是包了侧栏 UI）               |
| 评论（Disqus）                            | NexT `_third-party/comments/disqus.njk` + `source/js/comments.js`                                      | ❌ 丢失                  | 低：容器 + snippet，注意 `page.comments` |
| 统计（GA / 百度）                         | NexT `_third-party/analytics/*` + 对应 JS                                                              | ❌ 丢失                  | 低：两段 snippet 注入                    |
| OG / Twitter Card / canonical             | 核心 `open_graph()` helper + NexT `_partials/head/head-unique.njk`                                     | ⚠️ helper 保留，模板重写 | 低                                       |
| SEO meta / generator                      | 核心 `meta_generator()`                                                                                | ✅ 保留                  | 低                                       |
| sitemap / RSS                             | **当前没有**（无对应插件，`_site` 下无 xml）                                                           | ➖ 无                    | 若需要：装插件即可                       |
| 阅读进度                                  | NexT JS（`source/js/utils.js`）+ `_config.next.yml:197-203`                                            | ❌ 丢失                  | 中：约 40 行 JS                          |
| 回顶按钮                                  | NexT `_layout.njk` + `utils.js`                                                                        | ❌ 丢失                  | 低                                       |
| 书签                                      | NexT `source/js/bookmark.js`（当前 `bookmark.enable: false`）                                          | ❌ 丢失                  | 低（本来未启用）                         |
| 深色模式                                  | NexT `darkmode` / `lightdark`（当前 `darkmode: false`）                                                | ❌ 丢失                  | 中                                       |
| pjax 无刷新                               | NexT `pjax` + `@next-theme/pjax`（当前 `pjax: true`）                                                  | ❌ 丢失                  | 中（可用 instant.page 等替代）           |
| 侧栏（作者/社交/站点统计/友情链接）       | NexT `_macro/sidebar.njk` + `_partials/sidebar/site-overview.njk`                                      | ❌ 丢失                  | 中：纯模板 + CSS                         |
| 页头 / 菜单                               | NexT `_partials/header/*`                                                                              | ❌ 丢失                  | 低-中                                    |
| 页脚 / 版权 / 备案                        | NexT `_partials/footer.njk`                                                                            | ❌ 丢失                  | 低                                       |
| 文章 meta（日期/分类/标签/字数/阅读时长） | NexT `_partials/post/post-meta.njk` + `symbolsCount/symbolsTime` helper                                | ⚠️ 数据在，展示重写      | 中                                       |
| 上一篇 / 下一篇                           | 数据由核心生成器提供（`page.prev` / `page.next`），NexT 出 UI                                          | ⚠️ 数据保留              | 低                                       |
| 404 页                                    | 无                                                                                                     | ➖ 无                    | 低（可选）                               |
| 站点级自定义样式                          | `source/css/custom.css`（**427 行**）经 NexT `custom_file_path.head` 注入                              | ❌ 选择器全失效          | **高**：按新 DOM 重写                    |

### 2.2 换主题不会丢的（白送）

- **内容本身**：`source/_posts/*.md`（85 篇，frontmatter 仅 5 个字段）。
- **生成器**：index / archive / tag / category / searchdb 全部读站点 `_config.yml`，与主题无关。
- **URL 结构**：`:year/:month/:day/:title/`、`page/2..9`、`archives/`、`tags/`、`categories/`（只要沿用 `per_page: 10`、`pagination_dir: page`、`tag_generator.enable_index_page` 等配置）。
- **代码高亮、TOC 数据、OG helper、meta generator**。
- **站点级资源**：`source/images/`（297 个文件）、`source/css/custom.css`（文件会被拷贝，但内容要重写）。
- **部署链路**：`.github/workflows/deploy.yml` 只做 `npm ci` → `npm run build` → 上传 `_site`，与主题无关；`.github/workflows/ci.yml` 只跑 lint + smoke test。

### 2.3 必须自己重写的

1. **全部 HTML 结构**（NexT 的 class 体系：`.main-inner` / `.post-block` / `.sidebar` / `.site-overview` / `.post-meta`…）。
2. **全部 CSS**：NexT 有 **92 个 `.styl`**，自研通常收敛为 1–2 份 CSS（含响应式断点、侧栏、代码块、分页、标签云、打印/深色模式）。
3. **交互 JS**：搜索、阅读进度、回顶、侧栏开关、深色模式、pjax（可选）。NexT 的 `source/js` 有 36 个文件（`utils.js` 单文件 20KB）。
4. **第三方注入片段**：Disqus、Google Analytics、百度统计。
5. **`custom.css` 的 427 行覆盖**。
6. **字体与图标**：NexT 用 Font Awesome 7 + 本地 vendor（`vendors.internal: local`，见 `_config.next.yml:432-435`），自研可换 SVG/icon font。

### 2.4 关键发现：正文零标签依赖

- `grep -rn '{%' source/_posts` → **0 命中**；frontmatter 仅 `layout / title / date / categories / tags`。
- NexT 在 `node_modules/hexo-theme-next/scripts/tags/index.js` 注册的 **20 个标签**（`note / subnote / tabs / subtabs / label / btn / button / grouppicture / mermaid / pdf / video / caniuse / centerquote / linkgrid / wavedrom` 等）**无一被使用**。

**结论**：内容迁移成本 ≈ 0，也不需要复刻 NexT 标签插件。唯一需要注意的是 **6 篇含原始 HTML 块**（`<div>` / `<table>` / `<script>`）的文章（如 `2014-09-07-es3-to-es5.md`、`2016-01-07-webcomponents.md`、`2023-01-14-how-sandbox-works.md` 等），换主题后要人工回归样式。

> 附：`_config.yml` 中 `skip_render: '_posts/2020-09-02-missing-daddy.md'`，该文不参与渲染，所以 `_site` 里文章页是 **84** 个（85 − 1）。

---

## 3. 工作量估算

### 3.1 参照系：NexT 体量 vs 自研体量

| 维度     | NexT 8.29.0                                                        | 自研「够用版」           |
| -------- | ------------------------------------------------------------------ | ------------------------ |
| 模板     | **73** 个 `.njk`（`layout/`）                                      | 15–20 个                 |
| 样式     | **92** 个 `.styl`（`source/css/`），编译产物 `main.css` 51KB       | 1–2 份 CSS，目标 15–30KB |
| 脚本 JS  | **36** 个（`source/js/`），`utils.js` 单文件 20KB                  | 1–2 份，目标 < 20KB      |
| 构建脚本 | **40** 个（`scripts/`，含 13 filters / 7 helpers / events / tags） | 0–3 个                   |
| 语言     | **25** 个 `.yml`                                                   | 1 个（zh-CN）            |
| 主题配置 | `_config.yml` **917 行**                                           | 50–150 行                |

（统计命令：`find layout -type f | wc -l`、`find source/css -type f | wc -l`、`find source/js -type f | wc -l`、`find scripts -type f | wc -l`、`find languages -name '*.yml' | wc -l`。）

### 3.2 人日粗估（单人，熟悉 Hexo 与前端）

| 模块                 | 交付物                                                                | 人日           |
| -------------------- | --------------------------------------------------------------------- | -------------- |
| 骨架与构建           | `themes/<name>/`、`_layout` / `index`、设计 token、基础排版、本地资源 | 1–2            |
| head / SEO           | meta、OG、canonical、generator、favicon、语言                         | 1              |
| 首页 + 分页          | `index.njk`、`paginator()`、摘要与分页样式                            | 1              |
| 文章页               | `post.njk`、post-meta、标签/分类、上下篇、正文排版                    | 1.5–2          |
| 归档 / 标签 / 分类   | 3 个模板 + `tagcloud()` + 标签索引页                                  | 1–1.5          |
| 侧栏                 | 作者 / 社交 / 站点统计 / 友情链接 / TOC                               | 1.5            |
| 本地搜索             | 复用 searchdb 数据，自写 UI 与 JS                                     | 1–1.5          |
| 代码高亮             | 复用核心 highlight，补复制按钮 / 行号样式                             | 0.5–1          |
| 评论 / 统计          | Disqus + GA + 百度统计注入                                            | 0.5–1          |
| 交互                 | 阅读进度、回顶、侧栏开关、深色模式、pjax（可选）                      | 1.5–2          |
| i18n / 无障碍 / 性能 | `zh-CN.yml`、语义化、`prefers-reduced-motion`                         | 1              |
| 迁移与回归           | 配置搬迁、`custom.css` 重写、逐页 diff、CI                            | 2–3            |
| **合计**             |                                                                       | **12–18 人日** |

**MVP**（首页 + 文章 + 归档/标签/分类 + 基础 CSS + 复用高亮/TOC/搜索数据 + 评论统计注入）：**5–8 人日**。

### 3.3 难点排序（按风险从高到低）

1. **视觉还原 / 重设计**：NexT 的响应式（`mobile_layout_economy`）、宽屏双栏、Muse scheme 的层叠规则都耦合在 class 上；自研等于重画一套。这是最大工作量。
2. **`custom.css` 427 行的处置**：不是「删掉就完事」，而是要判断哪些视觉意图（宣纸底 `#F5F3EE`、朱砂 `#9C2F26`、左对齐、720px 主列）需要在新 DOM 上重建。
3. **搜索体验**：数据白送（`search.json` 约 700KB / 85 篇），但加载、索引、高亮、结果排版要重写；`preload: true` 意味着首屏就要拉 700KB。
4. **分页 URL 稳定性**：沿用 `per_page: 10` / `pagination_dir: page` 即可不变；风险在于误改 `index_generator.layout` 或 `tag_generator.enable_index_page`。
5. **代码高亮主题一致性**：`_config.next.yml:179-190` 的 `codeblock.theme.light/dark` 是 NexT 私有配置，自研要自己挑 highlight.js 主题并统一明暗。
6. **SEO / OG / 结构化数据**：核心 `open_graph()` 够用，但 NexT 在 `_macro/post.njk` 里还输出了 `schema.org` 的 `Article / Person / Organization / WebPage` 微数据，需要手工复刻。
7. **sitemap / RSS**：当前**没有**，属「新增」而非「迁移」，各约 0.5 人日（`hexo-generator-sitemap` / `hexo-generator-feed` + 模板 `<link>`）。
8. **交互细节**：pjax、深色模式、阅读进度在 NexT 里「开箱即用」，自研要一个个补。

---

## 4. 迁移路径

**总原则：并行新建，不原地改造。** 利用 `themes/<name>` 优先级高于 npm 主题这一机制（`hexo/dist/hexo/load_config.js:55-68`），本地主题天然可回退。

### 阶段 0 — 基线

- `npm run build && npm test` 全绿。
- 记录基线：`_site` 共 **234 个 html**（文章页 84、首页与分页 9、`archives/` 60、`tags/` 53（含标签索引与分页）、`categories/` 28（含多级子分类与分页））、`search.json`（722,649 字节）、**无 sitemap / RSS / 404**。
- `git tag baseline-next`。

### 阶段 1 — 骨架

- 新建 `themes/<name>/`（`_config.yml`、`layout/_layout.njk`、`layout/index.njk`、`source/css/main.css`）。
- `_config.yml` 改 `theme: <name>`（也可先 `theme: false` 验证生成器独立工作）。
- 验证：`npm run build` 能产出 `index.html`、文章页、`archives/`、`tags/`、`categories/`、`search.json`。

### 阶段 2 — 配置搬迁

- `_config.next.yml` **改名保留**为 `_config.<name>.yml`（不要删），只保留自研主题真正读取的键；其余 NexT 键删除，避免误导。
- 站点级开关**保持不动**：`per_page`、`pagination_dir`、`index_generator`、`archive_dir/tag_dir/category_dir`、`highlight`、`url/permalink`、`skip_render`。
- 把 `source/_data/head.njk` 的 `<link rel="stylesheet" href="/css/custom.css">` 迁入自研 head 模板（或用 `hexo.extend.injector.register('head_end', ...)`）。

### 阶段 3 — 逐页面对齐

- 顺序：`index` → `post` → `archive` → `tag` → `category` → `page`。
- 每对齐一类，`npm run server` + 与基线 `_site` 截图/diff 对比。
- 优先复用核心 helper：`paginator()`（`dist/plugins/helper/index.js:40`）、`tagcloud()`（:51-53）、`toc()`（:54）、`list_tags()`、`list_categories()`、`list_archives()`、`open_graph()`、`meta_generator()`、`css()` / `js()`、`partial()`。

### 阶段 4 — 交互与第三方

- **搜索**：保留 `hexo-generator-searchdb`（默认输出 `search.json`），自写 UI 与 JS。
- **评论 / 统计**：用 `hexo.extend.injector.register('body_end', ..., 'post')` 精确注入 Disqus / GA / 百度统计（<https://hexo.io/api/injector>）。
- **交互**：阅读进度、回顶、侧栏开关、深色模式自写 JS。

### 阶段 5 — 回归验证

- `npm run lint && npm test`。
- **URL 集合 diff**：基线 234 个 html + `search.json` 必须一一对应（重点检查分页 `page/2..9`、标签索引 `/tags/`、分类索引 `/categories/`）。
- **内容完整性**：每篇文章的正文标记串存在（可扩充 `test/smoke.test.js`，当前只校验 1 个标记串）。
- **6 篇含原始 HTML 的文章**人工检查。
- Lighthouse / 可访问性抽查、`prefers-reduced-motion`。

### 阶段 6 — 收尾

- 从 `package.json` 移除 `hexo-theme-next`（不删也无妨，本地主题优先）。
- 同步更新 `AGENTS.md` 中主题相关描述（本次评估不改动其它文件）。

### 4.1 可回退策略

- **零风险切换**：只要不删 `node_modules/hexo-theme-next` 与 `_config.next.yml`，把 `theme:` 改回 `next` 即恢复原状。
- **本地与 npm 并存**：`themes/<name>/` 存在时本地优先，npm 主题仍在也无害。
- **Git 回退**：`git checkout baseline-next`；建议分支 `feat/custom-theme`，每阶段一个 commit。
- **CI 的局限**：当前 CI 只跑 lint + smoke test，**不校验视觉**，视觉回归必须靠人工/截图。

---

## 5. 收益与风险 + 方案对比

### 5.1 四个方案对比

| 方案                            | 收益                                                                               | 成本 / 风险                                                                                                                   | 适合                      |
| ------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| **A. 自研主题**                 | 完全掌控 DOM/CSS/JS；体积最小；无 NexT 升级负担；`custom.css` 的「特异性战争」消失 | 12–18 人日；视觉要重画；交互要重写；长期自维护                                                                                | 想要独特视觉 / 长期品牌化 |
| **B. 深度定制 NexT**            | 0 迁移成本；继续吃 NexT 更新；可用 `custom_file_path` / `theme_inject` 注入        | 已接近极限：427 行覆盖说明补丁成本高于重写；NexT 升级可能再次破坏覆盖                                                         | 现状可接受、只求局部改    |
| **C. 换更轻主题**               | 1–3 天切换                                                                         | 视觉剧变；插件兼容性未知；同样要重写 `custom.css`；中文排版未必更好                                                           | 想快速减负、不在意视觉    |
| **D. 换生成器（Astro / Hugo）** | 性能与生态                                                                         | 85 篇 Markdown 迁移（frontmatter / 路径 / 图片 / 代码围栏）；必须保持既有 permalink；搜索/评论/统计全重接；构建与部署链路重写 | 有明确性能 / 工程诉求     |

### 5.2 收益

- **体积**：`_site` 共 218MB（主要是 297 张图片）；CSS/JS 侧 NexT 合计约 90KB（`main.css` 50KB、本地 JS 约 37KB、`noscript.css` <1KB），自研有把握压到 15–30KB（不含字体/图标）。
- **可控性**：DOM 自定后，`custom.css` 那 427 行高特异性覆盖（如 `.post-body .highlight [class*='hljs-']`）不再需要。
- **依赖面**：去掉 NexT 的 40 个 scripts 及其对 `@adobe/css-tools`、prism、`@next-theme/pjax` 等的隐式依赖。
- **构建速度**：模板从 73 → 20，`hexo generate`（当前 234 页）会更快。

### 5.3 风险

1. **视觉回归**（最大风险）：NexT 的响应式 / 双栏 / 代码块样式是「看不见的工作量」。
2. **交互缺失**：pjax、深色模式、阅读进度、搜索体验任一没做好，都会比现状差。
3. **维护责任转移**：从「跟随 NexT 升级」变成「自己维护」，浏览器兼容与安全要自己跟。
4. **第三方耦合**：Disqus / GA / 百度统计注入点若漏掉，会造成统计数据断点。
5. **SEO 细节**：OG / Twitter Card / canonical / schema.org 微数据要手工对齐，否则影响分享与搜索展现。

### 5.4 推荐

**推荐 A（自研），但分两步走**：先做「最小可用主题」（MVP），跑通构建与部署、保持 URL 与内容不变；再逐页面对齐视觉与交互。理由：

- 内容层零耦合（§2.4），迁移风险低；
- 现有 `custom.css` 的 427 行覆盖证明 NexT 的 DOM 已不适合本站审美，继续打补丁的边际成本高于重写；
- 站点规模小（85 篇 / 234 页），自研的长期维护负担可控；
- `themes/<name>` 优先级机制让「试错」几乎零成本。

**不推荐 D（换生成器）**：85 篇中文文章 + 既有 permalink + 已接入的搜索 / 评论 / 统计，迁移收益（性能）对静态博客不明显，风险与工作量远大于收益。

---

## 6. 结论

### 6.1 判定：**有条件可行**

三个前提：

1. 接受 **12–18 人日**（MVP 5–8 人日）的投入；
2. 接受视觉需要**重设计 / 重对齐**，而不是「无缝替换」；
3. 接受维护责任从 NexT 转移到自己。

### 6.2 最小可行第一步

1. `git tag baseline-next`；
2. 新建 `themes/yanni/`，只写：`_config.yml`、`layout/_layout.njk`、`layout/index.njk`、`layout/post.njk`、`layout/archive.njk`、`layout/tag.njk`、`layout/category.njk`、`source/css/main.css`；
3. `_config.yml` 改 `theme: yanni`（`_config.next.yml` 先改名保留，**不删**）；
4. `npm run build && npm test`，确认产物与基线一致（234 个 html + `search.json`）；
5. 之后再补 head/SEO、侧栏、搜索 UI、评论统计、交互 JS。

---

## 附录：来源清单

### Hexo 8.1.2 官方文档

- 主题结构：<https://hexo.io/docs/themes>
- 模板 / 布局 / 回退：<https://hexo.io/docs/templates>
- 变量：<https://hexo.io/docs/variables>
- 助手（paginator / tagcloud / toc / list_tags / open_graph / css / js / partial）：<https://hexo.io/docs/helpers>
- 数据文件：<https://hexo.io/docs/data-files>
- 配置（含 `theme_config` / `_config.[theme].yml` 合并优先级）：<https://hexo.io/docs/configuration#Alternate-Theme-Config>
- Injector：<https://hexo.io/api/injector>
- Themes API：<https://hexo.io/api/themes>

### Hexo 源码（`node_modules/hexo/dist/`）

- `hexo/load_config.js:55-68` —— 主题查找顺序（`themes/<name>` 优先）
- `hexo/load_theme_config.js:35-40`、`hexo/index.js:70-73` —— 主题配置合并
- `theme/index.js:18-26` —— `Theme extends Box`，处理器链 config/i18n/source/view
- `theme/processors/config.js:18`、`view.js:15`、`source.js:56` —— `_config.*` / `layout/*path` / `source/` 处理
- `plugins/renderer/index.js:14-15` —— 内置 `.njk` / `.j2` 渲染器
- `plugins/generator/post.js:12-19` —— `prev` / `next` 与布局回退
- `plugins/processor/data.js` —— `_data/*path`
- `plugins/highlight/highlight.js` —— highlight.js 过滤器
- `plugins/helper/index.js:40`（paginator）、`:51-53`（tagcloud）、`:54`（toc）
- `hexo/default_config.js` —— `highlight` / `per_page` / `theme` 默认值

### 插件源码

- `hexo-pagination/lib/pagination.js:5-66`
- `hexo-generator-index/lib/generator.js:14-18`
- `hexo-generator-archive/lib/generator.js:23-27`
- `hexo-generator-tag/lib/generator.js:17-21,38`
- `hexo-generator-category/lib/generator.js:15-19`
- `hexo-generator-searchdb/index.js:7-11`、`lib/json_generator.js`、`lib/database.js`

### NexT 源码（`node_modules/hexo-theme-next/`）

- `_config.yml:21-32` —— `custom_file_path`
- `scripts/events/lib/utils.js:66-83` —— 注入点定义
- `scripts/events/lib/injects.js:56-58` —— `theme_inject` 执行
- `scripts/filters/default-injects.js:7-20` —— 自定义文件注入
- `scripts/tags/index.js` —— 20 个标签插件注册
- `layout/_layout.njk`、`layout/index.njk`、`layout/post.njk`、`layout/archive.njk`、`layout/tag.njk`、`layout/category.njk`
- `layout/_macro/post.njk`、`layout/_macro/sidebar.njk`
- `layout/_partials/head/head.njk`、`pagination.njk`、`post/post-meta.njk`、`sidebar/site-overview.njk`、`footer.njk`
- `layout/_third-party/search/localsearch.njk`、`comments/disqus.njk`、`analytics/*`
- `source/js/utils.js`、`bookmark.js`、`motion.js`、`pjax.js`、`sidebar.js`、`next-boot.js`

### 本站事实

- `_config.yml`：`theme: next`、`index_generator.per_page: 10`、`per_page: 10`、`pagination_dir: page`、`highlight.hljs: false`、`skip_render`
- `_config.next.yml`：90 个顶层键；`custom_file_path.head: source/_data/head.njk`（:11-12）；`local_search.enable: true`（:408-413）；`disqus.enable: true`（:339-342）；`reading_progress.enable: true`（:197-203）；`pjax: true`（:291）；`vendors.internal: local`（:432-435）
- `source/_data/head.njk`（2 行，注入 `/css/custom.css`）
- `source/css/custom.css`（427 行，全部针对 NexT 类名）
- `source/_posts/`：85 篇，frontmatter 仅 `layout/title/date/categories/tags`，`{%` 出现 0 次，6 篇含原始 HTML 块
- `_site/`：234 个 html、`search.json`（722,649 字节）、无 sitemap / RSS / 404
- `.github/workflows/ci.yml`（lint + test）、`.github/workflows/deploy.yml`（`npm ci` → `npm run build` → `actions/upload-pages-artifact` + `actions/deploy-pages`）
