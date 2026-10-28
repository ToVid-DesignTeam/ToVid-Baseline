# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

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