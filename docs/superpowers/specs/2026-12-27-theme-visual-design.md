# 主题视觉升级设计：东方书卷 · 活字感

日期：2026-12-27
主题：Hexo NexT 8.29.0（scheme: Muse）
状态：已完成（2026-12-27 实施并验收）

## 1. Intent & why

现状是 NexT Muse 的默认观感：纯白底、居中标题、正文两端对齐、亮绿阅读进度条、每个区块 `fadeIn*` 入场。功能齐全但「模板感」重、缺乏辨识度。

目标：把视觉升级为「东方书卷 · 活字感」——安静、克制、有纸质书卷气，同时服务两类内容（技术长文 + 中文读书笔记）。让访客第一眼感到「这是一个有审美主张的博客」，而不是「一个默认主题的博客」。

已确认的方向选择：

- 强调色：**朱砂红**（暖，印章感）
- 侧栏：**保留，可展开/折叠**

## 2. Goals / non-goals / anti-goals

**Goals**

- 建立统一的设计 token（配色、字体、间距、线宽），全页一致。
- 消除「模板感三件套」：居中标题、两端对齐、亮绿进度条、全套入场动效。
- 提升中文长文的阅读体验（行宽、行距、段落节奏）。
- 保持可维护：不修改主题源码，升级主题不冲突。

**Non-goals**

- 不做暗色模式（本期）。
- 不做内容/信息架构重构（文章、分类、标签不变）。
- 不改构建/部署链路。

**Anti-goals（做到这些即算失败）**

- 撞进 AI 生成页俗套：**无意识地**照搬「奶油底 + 衬线 + 陶土橙」这类默认组合。本套是有意识的东方书卷——低饱和宣纸、单一沉朱砂、宋体标题、大量留白、几乎无装饰，与那种堆砌感有本质区别。全大写眉标、中点分隔 meta、卡片式 SaaS 布局同样避免。
- 满页朱砂、到处装饰、为「东方」而堆砌纹样。
- 为了视觉效果牺牲可读性（行宽过大、对比不足、动效干扰阅读）。

## 3. Constraints

- `_config.next.yml` 由 NexT 托管，只改视觉相关字段（font / motion / reading_progress / codeblock / text_align / theme_color 等），不重写整份。
- 细节覆写走 NexT 的 `custom_file_path` 机制：启用后指向 `source/css/custom.css`（新建），**不改 `node_modules/hexo-theme-next`**。
- 中文字体需可控加载（系统字体栈优先，避免强依赖外部 CDN 造成首屏闪烁）。
- 尊重 `prefers-reduced-motion`。
- 响应式到移动端；移动端默认折叠侧栏。

## 4. Approaches（实现途径）

1. **配置 + 自定义 CSS（选定）**：`_config.next.yml` 调开关与 token，`source/css/custom.css` 覆写细节。可逆、可升级、可迭代。
2. fork/改主题源码：不可维护，升级即冲突。✗
3. 换主题或换 scheme：丧失现有插件/配置/内容结构。✗

选定 1。理由：视觉升级 90% 可由「配置 + 一份覆写 CSS」完成，且完全隔离于主题升级。

## 5. 设计 Token

### Color

| 名称     | 值        | 用途                                                       |
| -------- | --------- | ---------------------------------------------------------- |
| paper    | `#F5F3EE` | 页面底（宣纸）                                             |
| paper-2  | `#FBF9F3` | 卡片 / 代码块底                                            |
| ink      | `#1F1C1A` | 正文墨色                                                   |
| ink-soft | `#6B645C` | 次要文字、meta                                             |
| cinnabar | `#9C2F26` | **唯一强调**：链接 hover、阅读进度条、分类标记、印章式点缀 |
| line     | `#E3DCCE` | 细分隔线、边框                                             |
| code-bg  | `#F1ECE0` | 代码块底                                                   |

### Type

- 标题：`Noto Serif SC`, `Source Han Serif SC`, `Songti SC`, serif（中文衬线），墨色，标题字号分级，字距略宽。
- 正文：`-apple-system`, `PingFang SC`, `Microsoft YaHei`, `Helvetica Neue`, sans-serif，16–17px，行高 1.8。
- 代码：`ui-monospace`, `SFMono-Regular`, `Menlo`, monospace。
- 正文行宽 < 80 字符（中文约 38–42 字）。

### Layout

- 单栏正文，内容宽约 720px，**左对齐**。
- 侧栏：保留，默认展开，可折叠（复用 NexT Muse 的侧栏 toggle）；收窄、弱化，不抢正文。
- 区块垂直间距 3–4rem；页头/页脚用细分隔线分区。

### Principles

- 留白即高级；全页只有朱砂一处强调。
- 去掉全部入场动效（`motion.enable: false` 或清空 transition），仅保留 hover 反馈。
- 结构即信息：细分隔线、克制的眉标（不全大写、不中点分隔）。
- 一处大胆：把「朱砂 + 衬线大标题」作为唯一记忆点，其余安静。

## 6. 组件规范（覆写要点）

- **站名/页头**：标题左对齐、衬线、墨色；副标题「夜莺」弱化为小字；去掉 Muse 的黑底白字块。搜索入口保持。
- **导航**：文字链接，hover 变朱砂；去掉 badge 底色块（或改为极浅）。
- **文章标题**：左对齐、衬线、大字号；meta（日期/分类/标签）用 `ink-soft` 小字，不用中点堆叠。
- **正文**：左对齐（弃 `text_align: justify`）；段落间距舒展；引文用左侧细朱砂线 + 衬线，不用大号花括号。
- **代码块**：`code-bg` 底、`line` 细边、等宽；圆角极小或 0；默认关 copy_button（保持），语言标签弱化。
- **链接**：墨色，hover 变朱砂 + 细下划线。
- **标签/分类**：细线 chip（`line` 边、`ink-soft` 字），hover 变朱砂边。
- **阅读进度条**：`#85DB9E` → `cinnabar`。
- **页脚**：细分隔线，简化，去掉 heart 动画。
- **GitHub 缎带**：移除（`github_banner.enable: false`）。
- **theme_color / headband**：`theme_color` 保持中性（米白/墨）；顶部 3px `.headband` 移除或改朱砂。
- **侧栏**：改为宣纸底 + 细线，与正文同色系；`sidebar.width_expanded` 收窄。
- **回顶部**：保留，样式收敛为细线圆钮。

## 7. 侧栏行为

- 桌面端默认展开，可点击 toggle 折叠（NexT Muse 自带行为，保留）。
- 折叠后正文列宽自适应。
- 移动端默认折叠，行为沿用 NexT。

## 8. 验收方式（Chrome）

- 启动 `npm run server`，用浏览器逐页截图：首页、文章页、归档、标签、分类、搜索。
- 桌面（≥1280）与移动（≈390）两档。
- 检查：无模板感三件套；仅一处强调色；行宽/行距舒适；侧栏折叠正常；无控制台错误；`prefers-reduced-motion` 下无动效。
- 构建通过：`npm run build`、`npm run lint`、`npm test`。

## 9. 留给实现者（builder）的决定

- 中文衬线字体的具体加载方式（系统 `Songti SC`/`Noto Serif SC` 栈 vs 引入字体文件），以「无 FOUT、离线可用」为约束由实现者定。
- custom.css 内选择器的具体写法（依赖 NexT 8.29 的类名，实现时按实际 DOM 调整）。
- 是否保留 Muse 的 `avatar` 圆形旋转（`rotated: true`）——默认改为克制（不旋转）。

### 实现者要点（来自 builder 审阅）

- 自定义样式用 `source/_data/styles.styl`（`_data` 由 data processor 消费、不落 `public`），而非 `custom_file_path` 指向 `.css`。
- `font.enable: false` 时 `font.global.family: Lato` 仍会生效，必须显式改；走系统字体栈需 `external: false`。
- 内容宽无配置字段，需覆写 `.main-inner`；正文 ≥1200px 被 NexT 提到 18px，需覆写回 16–17px；`body line-height: 2` 覆写为 1.8。
- meta 分隔符实际是 `|`（非中点），需覆写。
- 侧栏宽度用 `sidebar.width_expanded`（当前 320）。
- `prefers-reduced-motion` NexT 不处理，需自建 media query。
- 需一并弱化的元素（否则破坏「单一强调」）：首页 `read_more_btn` 黑底按钮、分页、post-nav、note/tabs、表格、搜索弹窗、`links-of-author` 随机彩色图标、顶部 3px `.headband`、`.bookmark` 固定图标、页脚 heart 红。

## 10. 实施顺序（概览，详细步骤在 plan 中展开）

1. 启用 `custom_file_path`，建 `source/css/custom.css` 骨架与 CSS 变量。
2. 改 `_config.next.yml` 视觉字段（font / motion / text_align / reading_progress / codeblock / theme_color）。
3. 写覆写样式，分区块推进（页头 → 导航 → 文章 → 代码/引文 → 标签 → 页脚）。
4. 每步用 Chrome 截图自检、迭代。
5. 响应式与 reduced-motion 检查；构建/测试收尾。
