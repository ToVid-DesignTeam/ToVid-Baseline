# grid-kit · SaaS 栅格系统

> **给 AI 的说明：** 本目录是一套已定稿的栅格系统。请按「接入步骤」把项目外框迁移到 `GridLayout`，并按「迁移检查清单」逐页改造。
> **不要修改 `spec.ts` 中的规则数值**；如有冲突，先向用户确认。

依赖：仅 React 18+，不依赖 Tailwind 或其它样式库。

```
grid-kit/
├─ spec.ts         规则常量 + 纯计算（无 UI 依赖）
├─ GridLayout.tsx  应用外框、<Span>、useGrid()
└─ index.ts        统一导出
```

---

## 1. 规则

### 基础参数

| 参数 | 值 | 说明 |
|---|---|---|
| 列数 | 24 | 固定 |
| 槽宽 Gutter | 16px | 列间距 = 行间距 |
| 导航栏 | 展开 240px / 折叠 64px | 固定 |
| 内边距 | 24px | ≤ 1920 固定；> 1920 按容器方案计算 |
| 列宽 | 自动 | `minmax(0, 1fr)` |
| 页面最小宽度 | 1280px | 更窄时横向滚动 |

### 公式

```
CONTENT = W − NAV
FRAME   = 流式：CONTENT；限宽且 W > 1920：min(CONTENT, 1680)
USABLE  = FRAME − 2 × PAD
C       = (USABLE − 23 × 16) ÷ 24
跨 n 列 = n × C + (n − 1) × 16
```

### 断点与导航

| 视口 W | 导航 | 展开方式 |
|---|---|---|
| > 1920 | 240 | 推挤式，容器方案生效 |
| 1366 ~ 1920 | 240（默认展开） | 推挤式：占位，内容区重新计算 |
| 1281 ~ 1365 | 64（默认折叠） | 覆盖式：浮层 + 遮罩，不占位 |
| ≤ 1280 | 64（锁定） | 禁止展开；页面锁 1280，横向滚动 |

进入新区间时，导航栏状态会重置。

### 容器方案（W > 1920 时生效；≤ 1920 时两者一致）

| 容器 | 适用 | > 1920 行为 |
|---|---|---|
| `fluid` 流式 | 看板、图表、大表格、多列指标卡 | 无最大宽度；`PAD = min(round(24 + (W − 1920) × 0.1), 120)` |
| `constrained` 限宽 | 表单、详情、文档、设置 | 内容框锁 1680 并居中，PAD 24，两侧留白 |

混合页（上看板 + 下表单）：整页用 `fluid`，下方表单模块内部局部 `max-width` 限宽。

### 内容密度

当 `USABLE < 1300` 时，`density = "compact"`（典型场景：1280 / 1366 / 1440 / 1536 视口）。规则：

- 多列卡片降列：4 列 → 3 列或 2 列，6 列 → 4 列
- 表格隐藏次要列，或把次要列折叠进「详情」
- 筛选栏允许换行，或把多余项收起到「更多筛选」
- 间距收紧一档（如 24 → 16），**字号不缩小**

---

## 2. 接入步骤

1. 把本目录放到 `src/grid-kit/`。
2. 在应用根部用 `GridLayout` 替换原有的「侧栏 + 内容区」外框：

```tsx
import { GridLayout, Span, useGrid } from "@/grid-kit"

<GridLayout
  container="fluid" // 由当前页面性质决定，可随路由切换
  navStyle={{ background: "#1B1B1F" }}
  nav={(g) => <MyNav collapsed={!g.navOpen} onToggle={g.toggleNav} canToggle={g.canToggle} />}
>
  <Page />
</GridLayout>
```

3. 页面内容直接作为栅格子项，用 `<Span n>` 跨列：

```tsx
function Dashboard() {
  const { density } = useGrid()
  const kpi = density === "compact" ? 8 : 6 // compact：一行 3 张；regular：一行 4 张
  return (
    <>
      <Span n={24}><PageHeader /></Span>
      {kpis.map((k) => <Span key={k.id} n={kpi}><KpiCard {...k} /></Span>)}
      <Span n={16}><Chart /></Span>
      <Span n={8}><Ranking /></Span>
    </>
  )
}
```

4. 原有导航组件只需负责两种形态：240 展开 / 64 折叠（仅图标 + tooltip）。导航容器的宽度、动画、覆盖式浮层与遮罩都由 `GridLayout` 处理。
   - 覆盖式状态下（`g.overlay`），点击导航项后调用 `g.setNavOpen(false)`。
5. 开发期可加 `showGrid` 查看栅格叠加层。

### `useGrid()` 返回值

| 字段 | 说明 |
|---|---|
| `W` / `CONTENT` / `FRAME` / `USABLE` / `PAD` / `C` / `SIDE` | 当前尺寸（px） |
| `mode` | `"wide"` / `"mid"` / `"locked"` |
| `navOpen` / `overlay` / `canToggle` | 导航状态 |
| `toggleNav()` / `setNavOpen(v)` | 控制导航（locked 时无效） |
| `density` | `"compact"` / `"regular"` |

---

## 3. 迁移检查清单（逐页执行）

原设计稿基于 1920×1080。实际笔记本常见的 CSS 视口为 **1280×720**（1080p 屏 + 150% 缩放）、**1536×864**（1080p 屏 + 125% 缩放）、1366×768、1440×900，扣除浏览器栏后的可用高度可能只有约 600px。

**宽度**

- [ ] 先列出所有写死像素宽度的布局（卡片、侧栏、筛选栏、表格列），再动手改
- [ ] 模块宽度改为 `<Span n>` 或弹性宽度；嵌套 flex 或 grid 的子项加 `min-width: 0`
- [ ] 按「内容密度」规则处理 compact 状态
- [ ] 长文本使用省略号加 tooltip，不撑破列

**高度**

- [ ] 以 1280×600 的可视区域为最低保障
- [ ] 弹窗、抽屉设置 `max-height: 85vh`，内容区内部滚动，底部操作栏固定
- [ ] 表格表头吸顶；长表单的操作栏吸底
- [ ] 图表、整屏模块不写死高度，用 `min-height` 或按容器自适应
- [ ] 压缩页头区域（标题、面包屑、Tab 合并为紧凑行）

**禁止**

- [ ] 不用 `zoom` 或 `transform: scale` 整体缩放页面（会导致文字发虚，弹层与鼠标坐标错位）
- [ ] 不随屏幕宽度缩小字号

**自查尺寸**：1280×600 · 1366×768 · 1440×900 · 1536×864 · 1920×1080 · 2560×1440

- 除 ≤ 1280 外，不出现横向滚动条
- 内容不被截断
- 导航三种行为（推挤 / 覆盖 / 锁定）正确
