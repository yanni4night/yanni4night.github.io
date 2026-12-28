# 自研 Hexo 主题设计：晨雾光园（单栏书页）

日期：2026-12-27
状态：已完成（2026-12-27 实施并通过回归）
前置调研：`docs/notes/2026-12-27-custom-hexo-theme-feasibility.md`

## 1. Intent & why

摆脱 NexT：不再给 NexT 打 427 行补丁（边际成本已高于重写），改为自研 `themes/yanni`。布局不复刻 Muse，采用**单栏书页**；视觉走**亮色「晨雾光园」**——宣纸底 + AI 生成的东方氛围图 + 一道极光光效，配绚丽但服务阅读的动效与交互亮点。

## 2. Goals / non-goals / anti-goals

**Goals**

- 完全掌控 DOM/CSS/JS；升级无 NexT 负担。
- 单栏书页，阅读节奏优先（行宽 ~680–720px、宽行距）。
- 「晨雾光园」：宣纸亮底 + 东方氛围图 + 唯一一道极光渐变强调。
- 动效有记忆点：hero 光带/视差、滚动揭示、页面转场、卡片辉光——且全部可关闭。
- 保持既有 URL 与内容不变；可一键回退 NexT。

**Non-goals**

- 不做暗色模式（本期）。
- 不做多栏杂志布局。
- 不迁移内容、不改 permalink。

**Anti-goals**

- 撞「近黑 + 酸性绿」「满屏玻璃卡片 + 蓝紫渐变」的 AI 俗套。
- 动效干扰阅读（正文不入场动画、不做无意义循环）。
- 为炫技牺牲性能/可访问性（重粒子、无 reduced-motion、阻塞首屏）。

## 3. Constraints

- 主题目录 `themes/yanni/`（Hexo 中优先于 npm 主题，天然可回退）。
- 模板引擎用 **Nunjucks**（Hexo 8 内置）。
- 复用现有插件：`hexo-generator-index/archive/category/tag/searchdb` + `hexo-renderer-marked/stylus`；第三方：highlight.js、Disqus、Google/百度统计。
- 部署链路（GitHub Actions → Pages）不变。
- 构建产物需与基线可比（234 html + search.json）。
- 尊重 `prefers-reduced-motion`；动效实现需轻量（CSS 优先，canvas 需懒加载 + 页面不可见时暂停）。

## 4. 布局（单栏书页）

```
┌───────────────────────────────────────────────┐
│ 人过不留名 雁过不留声          归档 标签 分类 ⌕ │  ← 报头（细线下划）
├───────────────────────────────────────────────┤
│  ┌──────────── hero 氛围图（视差/光带）──────┐  │  ← 首页/归档/分类/标签
│  │  标题（滚动逐行揭示）                     │  │
│  └──────────────────────────────────────────┘  │
│  正文单栏 680–720px                            │
│  ── 文章/归档列表（时间流）──                  │
│  ── 页脚：作者 · 统计 · 社交 · 版权 ──         │
└───────────────────────────────────────────────┘
```

- 报头：左站名（衬线）+ 右导航 + 搜索按钮；细线 `--line` 下划。
- 首页：hero 氛围图 + 站点一句话 + 文章时间流（标题/日期/摘要，滚动揭示）。
- 文章页：标题（衬线大字）→ meta → 正文 → 标签 chip → 上一篇/下一篇 → 评论。
- 归档：按年/月时间线；标签：标签云（大小渐变）；分类：层级树。三者均配主题氛围 hero。
- 页脚：作者卡、统计、社交、版权；细线分区。

## 5. 视觉方向：晨雾光园

### Color

| 名称     | 值                                                | 用途                                            |
| -------- | ------------------------------------------------- | ----------------------------------------------- |
| paper    | `#FBF9F3`                                         | 页面底（亮宣纸）                                |
| paper-2  | `#F4F1E9`                                         | 卡片/代码底/hero 叠加                           |
| ink      | `#1F1C1A`                                         | 正文墨                                          |
| ink-soft | `#6B645C`                                         | 次要                                            |
| aurora   | `linear-gradient(120deg,#38BDF8,#A78BFA,#F472B6)` | **唯一绚烂元素**：hero 光带、链接 hover、强调线 |
| line     | `#E6E1D6`                                         | 细分隔线                                        |

### Type

- 标题：中文衬线（`Noto Serif SC` / 思源宋体 / Songti SC），墨色，字距略宽。
- 正文：系统无衬线（PingFang SC / 微软雅黑），16–17px，行高 1.85。
- 代码：等宽。

### 氛围图策略

- **风格**：东方水彩 / 吉卜力感（与现有 `agnes-image` 出图一致），低饱和、留白多、无文字。
- **位置**：
  - 首页 hero：1 张主氛围（夜莺/光/庭院意象）。
  - 归档/标签/分类：各 1 张主题氛围。
  - 文章：用文章封面（若有），否则不强制。
  - 背景：可选极淡纹理铺底（默认关，避免干扰阅读）。
- **生成/资产**：用 `agnes-image` 生成 → webp 压缩（≤ ~150KB）→ `themes/yanni/source/images/`；hero 预加载。
- 数量克制：全站固定 ≤ 6 张。

## 6. 动效与交互（可关闭、服务阅读）

- **hero 光带**：CSS animated gradient（aurora），缓慢流动，纯 CSS、GPU 友好。
- **鼠标视差**：hero 图层随鼠标微移（rAF 节流，≤5 个图层）。
- **滚动揭示**：IntersectionObserver，标题逐行、段落/卡片淡入上移；仅首次。
- **页面转场**：pjax 平滑切换 + 内容淡入；失败回退整页。
- **卡片**：hover 浮起 + 极淡辉光（aurora 边）。
- **链接**：下划线滑动；hover 渐变色。
- **代码块**：仅在获得焦点/复制时微反馈；不做花哨扫描。
- **归档时间线**：滚动到当前节点时淡色高亮。
- 所有动效受 `prefers-reduced-motion: reduce` 一键关闭；提供右上角「动效开关」（存 localStorage）。

## 7. 组件规范

- 报头/页脚：细线分区，无卡片无阴影。
- 文章卡片（首页/归档）：纸底、细线边或无边、留白大；标题衬线。
- 标签 chip：`line` 细边、`ink-soft` 字、hover aurora。
- 代码块：`paper-2` 底、`line` 细边、等宽；highlight 配色基于 ink 系（不刺眼）。
- 搜索：报头按钮 → 全屏/弹层搜索（本地 search.json），结果高亮。
- 分页：文字链接，hover aurora。

## 8. 技术实现

- 目录：
  ```
  themes/yanni/
    _config.yml
    layout/  _layout.njk  index.njk  post.njk  archive.njk  tag.njk  category.njk  partials/...
    source/  css/  js/  images/
    languages/
  ```
- 站点 `_config.yml`：`theme: yanni`（`_config.next.yml` 改名保留，不删）。
- 搜索：`hexo-generator-searchdb` 生成 `search.json`；主题内 JS 读取。
- 代码高亮：highlight.js（本地 vendor 或 CDN，按现有 vendors 配置）。
- 动效 JS：主题内 `source/js/`，原生实现，无框架。
- 氛围图：`agnes-image` 预生成，随主题入库。
- 注入：统计/评论用主题 `_config.yml` 或站点 `head.njk`（新增）。

## 9. 验收

- `npm run build` 产物含 234 html + search.json；`npm test` 通过。
- Chrome 逐页：首页/文章/归档/标签/分类/搜索；桌面 1440 与移动 390。
- 检查：URL 与迁移前一致；无横向滚动；首屏不被动效阻塞；reduced-motion 下无动画；粒子/视口外动效暂停。
- 视觉对照：亮纸 + 东方氛围图 + 唯一 aurora 强调；正文阅读舒适。
- 可回退：切回 `theme: next` 后站点正常。

## 10. 迁移步骤（概览）

0. `git tag baseline-next`；
1. 建 `themes/yanni/` 骨架 + 最小模板，`theme: yanni`，构建通过（MVP）；
2. 迁配置（站名/导航/统计/评论/插件）；
3. 逐页面对齐（首页/文章/归档/标签/分类）+ 氛围图；
4. 动效与交互；
5. 响应式 + reduced-motion + 性能；
6. 回归（URL/构建/测试/截图）+ 收尾。

## 11. 留给实现者

- 具体类名/变量命名。
- 光带/粒子用纯 CSS 还是 canvas（先 CSS，不够再 canvas）。
- 氛围图具体提示词与数量。
- pjax 用现成库还是自写最小实现。
