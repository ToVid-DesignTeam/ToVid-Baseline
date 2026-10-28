# Aurora UI · AI 设计与实现规范（强制）

本工程的**唯一设计系统**是 Aurora Kit（目录 `src/aurora-kit`，纯本地文件，无任何 npm 依赖）。所有界面都必须用它的令牌、组件和模式来搭建，以保证全站视觉统一。以后只要修改这个包里的令牌或组件，所有使用到的地方都会同步更新。

## 0. 开始之前
1. 先读本文件，再读 `COMPONENTS.md`（组件目录与 API）。需要查具体令牌值时读 `tokens.json`；它由 `guidelines/styles.css` 生成，令牌以 `styles.css` 为准。
2. 需要参考组合方式时，读 `ds/*` 里对应的规范页（比如 `topbar.tsx` 里的 `Playground`），或者 `screens/*` 的界面范例。**只读，不复制改写。**
3. 只从 kit 入口导入：`@/aurora-kit`（或按文件位置写相对路径，如 `./aurora-kit`）、`@/aurora-kit/grid-kit`、`@/aurora-kit/showcase`；不要深层引用 `ds/*`。

## 1. 绝对禁止
- 在业务代码里修改 `src/aurora-kit` 内的文件。只有用户明确要求“调整设计规范”时才能改，并且要改在令牌或组件源头上。
- 硬编码色值（`#xxx`、`rgb()`）、任意阴影、任意圆角。颜色只能用令牌类：`bg-bg / bg-surface / bg-surface-2 / bg-surface-3 / text-fg / text-fg-2 / text-fg-3 / bg-accent / text-accent / bg-accent-soft / text-success / text-warning / text-danger / border-line / border-line-2`；阴影只用 `--shadow-card`、`--shadow-1` 至 `--shadow-4`、`--shadow-glow`、表格冻结列投影 `--shadow-freeze-l` / `--shadow-freeze-r`，以及画布 / 状态类 `--shadow-md` `--shadow-lg` `--shadow-xl` `--shadow-focus` `--shadow-success` `--shadow-error` `--shadow-drag` `--glow-accent` 这几个变量（写法如 `shadow-[var(--shadow-card)]`）；毛玻璃用 `bg-[var(--glass)]`。图表颜色只能取 `CHART_COLORS`。
- 用 Tailwind 视口断点类（`sm: md: lg: xl:`）做布局。布局由 24 列栅格（`g-sec` / `g-row` + `nn()` / `Span`）和密度（`useCompact()`）决定。
- 自己拼装 toast、通知、确认提醒、活动浮层。全局反馈只能用 `toast()` / `notify()` / `remind()` / `<ActivityCard />`。删除等需要用户确认的操作，用信息确认弹窗 `<ConfirmModal />`（不要求输入 DELETE 二次确认）。
- 安装任何 npm 包，或引入其他 UI 组件库、图标库。图标统一用 kit 内置图标：`ds/icons.tsx`（Lucide 子集，同名同 API，从 kit 入口导入）、`Icon` / `G` / `AnimIcon`。缺少的图标按 `ds/icons.tsx` 顶部说明追加，或者用 `guidelines/scripts/gen-icons.mjs` 批量生成（只在开发期把 lucide-react 临时装为数据源，生成后卸载）。
- 给面板或卡片加外框描边。层级靠背景色阶 `bg → surface → surface-2 → surface-3`，加上间距、圆角和阴影来建立。分割线只用在表格、长列表这类内容密集处。
- 按钮文字或图标折行（全局已强制 `white-space: nowrap`，不要覆盖）。
- 在界面里使用 emoji。

## 2. 令牌速查
| 类别 | 规则 |
|---|---|
| 主题 | 深色默认；在 `<html data-theme="light">` 上切换浅色，所有令牌自动切换 |
| 背景层级 | `bg #0A0A0F` 页面 → `surface #141420` 面板 / 卡片 → `surface-2 #1A1A28` 卡内区块 / 悬停 → `surface-3 #1F1F30` 控件 / 浮层 |
| 强调色 | `accent #8261FF`；品牌渐变 `linear-gradient(135deg,#8261FF,#3D7BFF)`，只用于会员、主推和 Hero（`gradients` 令牌） |
| 字体 | 正文 `font-sans`（思源黑体 Noto Sans SC）；数字用 `.num`（D-DIN PRO → Barlow，等宽数字）；代码用 `.mono` |
| 字阶 | 10 / 11 / 12 / 13 / 14 / 16 / 18 / 20 / 24 / 32 / 48（`typeScale`）；正文 14 Regular；标题字间距为负值 |
| 表单 | 表单项上下间距固定 `FIELD_GAP`（12px）；带框表单的标签和值 14px Regular；标签在上方或浮动标签时，标签用 12px Regular |
| 间距 | 4px 基础单位；组件内部 8 / 12 / 16，区块之间 32–80 |
| 圆角 | `rounded-xs 4` 标签 · `rounded-sm 8` 控件 · `rounded-md 12` 卡内块 · `rounded-lg 16` 面板 / 卡片 · `rounded-xl 20` Hero · `rounded-full` 胶囊 |
| 动效 | `ease-[var(--ease-ui8)]`，150 / 200 / 300ms；入场用 `anim-fade-up` / `anim-fade-down` / `anim-slide-l` |
| 图标 | 只用 kit 内置图标，不外链图标库；尺寸只取 16 / 20 / 24 / 32 / 40 / 48 / 64；线宽自动按规范（<24 → 0.75px，24–31 → 1px，32–39 → 1.75px，40–60 → 2px，>60 按比例），不要手动传 `strokeWidth`；面性用 `variant="solid"`；颜色用 `text-*` 令牌类，图标会继承当前文字颜色 |
| 滚动 | 全局隐藏滚动条但保留滚动；需要时加 `.scroll-hover`，或用 `<ScrollArea>`（支持滚轮、拖拽、按钮滚动） |

## 3. 布局（24 列栅格）
- 应用外框用 `<GridLayout container nav>`：左侧导航展开 240 / 折叠 64，24 列，槽宽 16。导航内容复用 `<SideNav>` 的结构。
- 页面内部：`<div className="g-sec">` 作为页面纵向区块；`<div className="g-row" style={nn(8, 12, compact)}>` 让子项各占 8 列（紧凑密度下占 12 列）。宽窄混排时，在子项上单独设置 `style={nn(16, 24, compact)}`。
- 卡片列表（项目 / 素材等）用 `<AutoGrid>` 自适应列数（最多 5 列），不按 24 列切分。
- 看板、展示类页面用 `container="fluid"`，表单、详情、文档类用 `"constrained"`。
- 内容区顶部统一用 `<TopBar>`：一级页面左侧放 `<PageTitle>`；二级及以下放 `<Breadcrumb>`（最多完整显示三级，超出折叠为 `第一级 … 倒数第二级 当前`）；步骤流页面左侧同样放 `<PageTitle>` 或 `<Breadcrumb>`，右侧放 `<BackSteps>` 步骤条，`<StepActions>` 作为悬浮条放在滚动内容区末尾（sticky 底部）；其他页面右侧放 `SearchAction / Dropdown / FilterAction / SortAction / SpaceAction`；列表排序统一用 `SortAction`（按钮只显示「排序」，规则为 名称 / 创建时间 / 更新时间 / 类型 + 正序 / 倒序）；按日期筛选用 `DateRangePicker`（默认今天向前 7 天）；一级页面以选项卡代替标题时左侧放 `UnderlineTabs`。

## 4. 组件选择
有对应组件就直接用组件，不要用原生元素重新拼。依次往下找：
1. 已有组件的对应变体（比如 `Btn v="ghost" s="sm"`）；
2. 用已有组件组合（比如 `Panel` + `Field` + `Btn`）；
3. 用令牌类写的本地小组件，放在业务目录里，命名清楚；
4. 原始值（几乎不允许）。

卡片按场景选：任务 / 项目列表（万象智作、万象画布）用 `MediaCard bare`（来源标签放 `badge`，未生成内容时缩略图用 `MediaBlank`）；灵感视频瀑布流用 `FeedVideoCard` + `MasonryGrid`（分批懒加载时末尾追加 `FeedVideoSkeleton`）；资产库文件与文件夹用 `AssetCard`（文件夹图标用 `AssetFolder`，根目录主题色取 `ASSET_TONE`），列表有选中项时顶部显示 `BatchBar`；目录树用 `TreeRow` + `TreeGroup`（展开时带竖向引导线）。

按语义选，不要按外观选：`danger` 只用于破坏性操作或错误，`Modal` 只用于需要中断操作的对话，不要拿 `Panel` 冒充弹窗。

元素分类颜色全系统统一，只能取 `ELEMENT_TONE`：商品 `pink` · 人物 `blue` · 场景（背景）`success` · 道具 `warning` · 文案（口播 / 旁白）`violet`。类型标签用 `<Tag tone={ELEMENT_TONE.x.tone}>`，文字高亮 / 浅底 / 胶囊分别用 `.text` / `.tint` / `.chip`；不要在业务代码里给分类写 `pink`、`blue` 等色名（自检会拦截）。

## 5. 新增或调整规范
用户要求修改设计规范时：
- 改**令牌**：编辑 `guidelines/styles.css` 里的 `[data-theme='dark']` 和 `[data-theme='light']` 两套变量（必须成对修改），然后运行 `node src/aurora-kit/guidelines/scripts/build-tokens.mjs` 更新 `tokens.json`。
- 改**组件**：编辑 `ds/<组件>.tsx`，保持对外 API 兼容；新增的公共组件要在 kit 根目录的 `index.ts` 导出，并登记到 `COMPONENTS.md`。
- 这样改完，所有引用处会自动更新，不要逐页去改业务代码。

## 6. 完成前自检
- 运行 `node src/aurora-kit/guidelines/scripts/check.mjs`，必须显示“通过”；有违规就逐条修正后重跑。
- 运行 `pnpm build`，确认页面能正常渲染。
- 搜索自己产出的文件，确认：没有 `#` 色值、任意阴影值（令牌变量除外），没有 `sm:` / `md:` / `lg:` 断点类，没有自建的 toast 或浮层，没有改动 `src/aurora-kit`，`package.json` 没有新增依赖。
