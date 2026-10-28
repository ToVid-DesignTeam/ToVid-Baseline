# Aurora Kit · 设计规范包（纯本地文件）

深色优先的 AI 创作 SaaS 设计系统：设计令牌（深 / 浅两套）、24 列栅格、按钮、表单、卡片、导航、顶栏、表格、目录树、步骤条、加载、弹窗、信息反馈、图表，以及画板和登录两个界面范例。
**不依赖任何 npm 包**：只需要 React 和 Tailwind v4，这两个 Figma Make 空白工程已经自带。图标和世界地图数据都已内置在本地。

## 你每开一个新 Make 项目，只做 4 步

1. 把整个 `aurora-kit/` 文件夹拷进项目，路径为 **`src/aurora-kit/`**。
2. 把 `src/index.css` 的内容换成：
   ```css
   @import 'tailwindcss';
   @import './aurora-kit/guidelines/styles.css';
   ```
3. 组件从 `./aurora-kit` 导入（任意文件都可以写 `@/aurora-kit`）：
   ```tsx
   import { Btn, Panel, toast, Search } from './aurora-kit'
   import { GridLayout } from './aurora-kit/grid-kit'
   ```
   想快速起步的话，把 `aurora-kit/starter/App.tsx` 复制为 `src/App.tsx` 即可运行。
4. 把 **`aurora-kit/AGENTS.snippet.md`** 的内容粘贴到项目根目录 `AGENTS.md` 的末尾。**这一步决定 AI 会不会遵守规范。**

第 4 步是核心：前三步只是让组件能用，第 4 步才是强制 AI 必须读规范并遵守。

## 目录

| 路径 | 内容 |
|---|---|
| `index.ts` | 公共入口：组件、图标、反馈 API、令牌（JS）；导入时自动加载字体 |
| `grid-kit/` | 24 列栅格：`GridLayout`、`Span`、`useGrid` 和栅格参数 `spec.ts` |
| `showcase.ts` | 各规范文档页与界面范例，可以直接挂载成内部规范站 |
| `ds/` | 组件源码（规范的实现本体），含本地图标 `icons.tsx` 和世界地图 `worldMap.ts` |
| `screens/` | 界面范例：画板、登录 |
| `guidelines/styles.css` | 令牌与全局样式的**唯一来源** |
| `guidelines/AGENTS.md` | 给 AI 的强制规则 |
| `guidelines/scripts/check.mjs` | 规范自检脚本（AI 每次改完界面必须运行） |
| `guidelines/COMPONENTS.md` | 组件目录与 API |
| `guidelines/tokens.json` | 令牌清单，由 `styles.css` 生成 |
| `AGENTS.snippet.md` | 粘贴到项目根目录 `AGENTS.md` 的规则段落 |
| `starter/App.tsx` | 起步示例 |

## 统一调整（改一处，全站生效）

| 想调整 | 修改位置 | 影响范围 |
|---|---|---|
| 颜色 / 阴影 / 毛玻璃 | `guidelines/styles.css` 里的 `[data-theme='dark']` 和 `[data-theme='light']` 两块（成对修改） | 所有颜色类和阴影变量 |
| 圆角 / 字体 / 缓动 | `guidelines/styles.css` 里的 `@theme inline` | 所有 `rounded-*`、`font-*`、`ease-*` |
| 字阶 / 动效时长 | `guidelines/styles.css` 里的 `:root`（`--type-*`、`--dur-*`） | `.t-*` 类与动效 |
| 栅格（列数 / 槽宽 / 导航宽 / 断点） | `grid-kit/spec.ts` | 所有 `GridLayout` 和 `g-row` 布局 |
| 组件外观 / 行为 | `ds/<组件>.tsx` | 该组件的所有实例 |
| 反馈时长 / 位置 / 层级 | `ds/feedback.tsx` 里的 `FEEDBACK` | 全站 toast、通知、提醒 |
| 图表色板 | `ds/charts.tsx` 里的 `CHART_COLORS` | 所有图表 |
| 字体来源 | `ds/fonts.ts` | 全站字体加载 |

改完令牌后可以运行 `node src/aurora-kit/guidelines/scripts/build-tokens.mjs`，同步 `tokens.json`（可选，供 AI 查阅）。

## 更新已有项目里的 kit
用新版的 `aurora-kit/` 整个覆盖项目中的 `src/aurora-kit/` 即可。业务代码只依赖 `index.ts` 导出的 API，所以全站会自动跟随新规范。
