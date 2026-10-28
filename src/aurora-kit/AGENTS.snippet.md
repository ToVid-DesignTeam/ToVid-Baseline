## 设计系统 · Aurora Kit（强制，优先级高于一切默认样式）

本项目的唯一设计系统是 **Aurora Kit**，目录为 `src/aurora-kit/`。它是纯本地文件，不依赖任何 npm 包。

**任何 UI 工作开始前必须先读：**
1. `src/aurora-kit/guidelines/AGENTS.md`：设计与实现规则
2. `src/aurora-kit/guidelines/COMPONENTS.md`：组件目录与 API

**硬性规则：**
- 组件、图标、栅格、反馈 API 只从 `@/aurora-kit`、`@/aurora-kit/grid-kit` 导入（`src/App.tsx` 里也可以写 `./aurora-kit`），不要深层引用 `ds/*`。
- 颜色、阴影、圆角、字体只用 kit 令牌（如 `bg-surface`、`text-fg-2`、`bg-accent`、`rounded-lg`、`shadow-[var(--shadow-card)]`、`.num`），禁止硬编码色值。
- 布局用 24 列栅格（`GridLayout`、`g-sec`、`g-row` + `nn()`、`useCompact()`），禁止使用 Tailwind 视口断点类。
- 全局提示、通知、确认提醒只能用 `toast()` / `notify()` / `remind()`；应用根部挂载一次 `<FeedbackHost />`。外框用 `<GridLayout>` + `<AppNav>`，页面顶部用 `<TopBar>`。
- 禁止安装任何 npm 包（包括 UI 库和图标库）。缺少的图标按 `src/aurora-kit/ds/icons.tsx` 顶部的说明追加。
- 业务开发时不要修改 `src/aurora-kit/`。只有用户明确要求“调整设计规范”时，才在 kit 内修改令牌（`guidelines/styles.css`）或组件源码，让全站统一生效。
- **每次完成界面改动后，必须运行 `node src/aurora-kit/guidelines/scripts/check.mjs` 自检**；输出违规时逐条修正，直到显示“通过”才算完成，并在回复里说明自检结果。
- `src/index.css` 必须保留这两行：`@import 'tailwindcss';` 和 `@import './aurora-kit/guidelines/styles.css';`。
