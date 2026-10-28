import { BP_COLLAPSE, BP_MIN, BP_WIDE, COLUMNS, DENSITY_COMPACT, FRAME_MAX, GUTTER, NAV_CLOSED, NAV_OPEN, PAD_BASE, PAD_MAX, PAD_STEP } from '../grid-kit'
import { cols, nn, spanPx, useCompact, useGrid, useShell } from './layout'
import { Icon, Panel, Tag } from './ui'

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2))

const modeLabel = { wide: '推挤式', mid: '覆盖式', locked: '锁定' } as const

function Metric({ k, v, hint, hot }: { k: string; v: string; hint?: string; hot?: boolean }) {
  return (
    <div className={`rounded-sm border px-3 py-2 ${hot ? 'border-accent/60 bg-accent-soft' : 'border-line bg-surface-2'}`}>
      <div className="text-[10px] font-semibold tracking-[0.06em] text-fg-3 uppercase">{k}</div>
      <div className="mono mt-0.5 truncate text-[15px] font-medium text-fg">{v}</div>
      {hint && <div className="truncate text-[10.5px] text-fg-3">{hint}</div>}
    </div>
  )
}

function Table({ head, rows, active }: { head: string[]; rows: string[][]; active?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[12.5px]">
        <thead>
          <tr className="text-[10px] font-semibold tracking-[0.06em] text-fg-3 uppercase">
            {head.map((h) => (
              <th key={h} className="px-4 py-2 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-t border-line">
          {rows.map((r, i) => (
            <tr key={i} className={i === active ? 'bg-accent-soft' : 'transition-colors hover:bg-surface-2'}>
              {r.map((c, j) => (
                <td key={j} className={`px-4 py-2 ${j === 0 ? 'mono font-medium whitespace-nowrap' : 'text-fg-2'} ${i === active && j === 0 ? 'text-accent' : ''}`}>
                  {c}
                  {i === active && j === 0 && <span className="ml-2 align-middle"><Tag tone="accent">当前</Tag></span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function GridDoc() {
  const g = useGrid()
  const compact = useCompact()
  const { showGrid, setShowGrid, container, setContainer } = useShell()
  const bpIndex = g.W > BP_WIDE ? 0 : g.mode === 'wide' ? 1 : g.mode === 'mid' ? 2 : 3
  const kpi = compact ? 8 : 6
  const layouts: { label: string; spans: number[] }[] = [
    { label: '整行', spans: [24] },
    { label: '二等分', spans: [12, 12] },
    { label: '三等分', spans: [8, 8, 8] },
    { label: '四等分', spans: [6, 6, 6, 6] },
    { label: '主次 2 : 1', spans: [16, 8] },
    { label: '主次 3 : 1', spans: [18, 6] },
    { label: '侧栏 + 主体', spans: [5, 19] },
  ]

  return (
    <div className="g-sec">
      {/* Live status */}
      <Panel
        title="实时栅格状态"
        meta={
          <div className="flex items-center gap-2">
            <div className="flex rounded-sm bg-surface-2 p-0.5">
              {(['fluid', 'constrained'] as const).map((c) => (
                <button key={c} onClick={() => setContainer(c)} className={`rounded-xs px-2 py-0.5 text-[11px] font-semibold transition-colors ${container === c ? 'bg-surface-3 text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
                  {c === 'fluid' ? '流式' : '限宽'}
                </button>
              ))}
            </div>
            <button onClick={() => setShowGrid(!showGrid)} className={`flex h-6 items-center gap-1 rounded-xs px-2 text-[11px] font-semibold transition-colors ${showGrid ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2 hover:text-fg'}`}>
              <Icon name="columns" size={12} />
              {showGrid ? '隐藏叠加层' : '显示叠加层'}
            </button>
          </div>
        }
      >
        <div style={{ ...cols(8, 4, compact), gap: 8 }}>
          <Metric k="视口 W" v={`${g.W}px`} hint={g.W === BP_MIN ? '已锁定最小宽度' : '页面宽度'} />
          <Metric k="导航" v={`${g.navShown}px`} hint={modeLabel[g.mode]} hot={g.overlay} />
          <Metric k="内容区" v={`${g.CONTENT}px`} hint="W − NAV" />
          <Metric k="内容框" v={`${g.FRAME}px`} hint={g.SIDE > 0 ? `两侧留白 ${fmt(g.SIDE)}px` : '= 内容区'} />
          <Metric k="内边距" v={`${g.PAD}px`} hint={g.PAD > PAD_BASE ? '宽屏递增' : '固定'} />
          <Metric k="可用宽度" v={`${g.USABLE}px`} hint="FRAME − 2 × PAD" />
          <Metric k="列宽 C" v={`${fmt(g.C)}px`} hint={`${COLUMNS} 列 · 槽宽 ${GUTTER}`} hot />
          <Metric k="密度" v={g.density === 'compact' ? '紧凑' : '常规'} hint={`阈值 ${DENSITY_COMPACT}px`} hot={compact} />
        </div>
        <p className="mt-3 text-[11.5px] text-fg-3">调整浏览器窗口宽度，数值、导航形态与下方所有示例会实时变化。打开叠加层可在任意页面核对对齐。</p>
      </Panel>

      {/* 24 columns aligned with the real page grid */}
      <div className="g-row" style={nn(1, 1, compact)}>
        {Array.from({ length: COLUMNS }).map((_, i) => (
          <div key={i} className="grid h-14 place-items-center rounded-xs border border-accent/30 bg-accent-soft">
            <span className="mono text-[11px] font-medium text-accent">{i + 1}</span>
          </div>
        ))}
      </div>

      {/* Span examples: rows are real page-level subgrids, so widths equal n × C + (n − 1) × 16 */}
      <div className="flex items-baseline justify-between border-b border-line pb-2">
        <h3 className="text-[11px] font-semibold tracking-[0.06em] text-fg-2 uppercase">跨列示例 · 与页面栅格完全对齐</h3>
        <span className="mono text-[11px] text-fg-3">跨 n 列 = n × C + (n − 1) × 16</span>
      </div>
      {layouts.map((l) => (
        <div key={l.label} className="g-row" style={{ rowGap: 4 }}>
          {l.spans.map((n, i) => (
            <div key={i} className="flex h-10 items-center justify-between gap-2 rounded-xs bg-surface px-3 transition-colors hover:border-accent/60 hover:bg-accent-soft" style={{ gridColumn: `span ${n} / span ${n}` }}>
              <span className="truncate text-[12px] font-semibold">
                {i === 0 && <span className="mr-2 text-fg-3">{l.label}</span>}
                <span className="mono text-accent">span {n}</span>
              </span>
              <span className="mono shrink-0 text-[11px] text-fg-3">{fmt(spanPx(n, g.C))}px</span>
            </div>
          ))}
        </div>
      ))}

      <div className="g-row" style={nn(12, 12, compact)}>
        <Panel title="基础参数" pad={false}>
          <Table
            head={['参数', '值', '说明']}
            rows={[
              ['列数', `${COLUMNS}`, '固定'],
              ['槽宽', `${GUTTER}px`, '列间距 = 行间距'],
              ['导航栏', `${NAV_OPEN} / ${NAV_CLOSED}px`, '展开 / 折叠，固定'],
              ['内边距', `${PAD_BASE}px`, `≤ ${BP_WIDE} 固定；> ${BP_WIDE} 按容器方案计算`],
              ['列宽', '自动', 'minmax(0, 1fr)'],
              ['页面最小宽度', `${BP_MIN}px`, '更窄时横向滚动'],
            ]}
          />
        </Panel>
        <Panel title="公式 · 代入当前值">
          <div className="mono space-y-2 text-[12px] leading-relaxed">
            {[
              ['CONTENT', 'W − NAV', `${g.W} − ${g.NAV} = ${g.CONTENT}`],
              ['FRAME', container === 'constrained' ? `W > ${BP_WIDE} ? min(CONTENT, ${FRAME_MAX}) : CONTENT` : 'CONTENT', `${g.FRAME}`],
              ['USABLE', 'FRAME − 2 × PAD', `${g.FRAME} − 2 × ${g.PAD} = ${g.USABLE}`],
              ['C', '(USABLE − 23 × 16) ÷ 24', `(${g.USABLE} − 368) ÷ 24 = ${fmt(g.C)}`],
              ['跨 6 列', '6 × C + 5 × 16', `${fmt(spanPx(6, g.C))}`],
              ['跨 12 列', '12 × C + 11 × 16', `${fmt(spanPx(12, g.C))}`],
            ].map(([k, f, v]) => (
              <div key={k} className="grid grid-cols-[72px_1fr] gap-3 rounded-xs bg-surface-2 px-3 py-2">
                <span className="font-medium text-accent">{k}</span>
                <div className="min-w-0">
                  <div className="truncate text-fg-2">{f}</div>
                  <div className="truncate text-fg">= {v}</div>
                </div>
              </div>
            ))}
            {container === 'fluid' && <div className="text-[11px] text-fg-3">宽屏内边距：PAD = min(round({PAD_BASE} + (W − {BP_WIDE}) × {PAD_STEP}), {PAD_MAX})</div>}
          </div>
        </Panel>
      </div>

      <div className="g-row" style={nn(12, 24, compact)}>
        <Panel title="断点与导航" meta="进入新区间时导航状态重置" pad={false}>
          <Table
            active={bpIndex}
            head={['视口 W', '导航', '展开方式']}
            rows={[
              [`> ${BP_WIDE}`, `${NAV_OPEN}（常驻展开）`, '推挤式，无收起操作；容器方案生效'],
              [`${BP_COLLAPSE} ~ ${BP_WIDE}`, `${NAV_OPEN}（默认展开）`, '推挤式：占位，内容区重新计算'],
              [`${BP_MIN} ~ ${BP_COLLAPSE - 1}`, `${NAV_CLOSED}（默认折叠）`, '覆盖式：浮层 + 遮罩，不占位'],
              [`< ${BP_MIN}`, `${NAV_CLOSED}（锁定）`, `禁止展开；页面锁 ${BP_MIN}，横向滚动`],
            ]}
          />
        </Panel>
        <Panel title="容器方案" meta={`W > ${BP_WIDE} 时生效`} pad={false}>
          <Table
            active={container === 'fluid' ? 0 : 1}
            head={['容器', '适用', `> ${BP_WIDE} 行为`]}
            rows={[
              ['fluid 流式', '看板、图表、大表格、多列指标卡', `无最大宽度；PAD 递增，上限 ${PAD_MAX}`],
              ['constrained 限宽', '表单、详情、文档、设置', `内容框锁 ${FRAME_MAX} 并居中，PAD ${PAD_BASE}`],
            ]}
          />
          <div className="border-t border-line px-4 py-2 text-[11px] text-fg-3">混合页（上看板 + 下表单）：整页用流式，下方表单模块内部局部限宽。本站：概览、字体、表单、栅格为限宽，其余展示页为流式。</div>
        </Panel>
      </div>

      <Panel title="内容密度" meta={`USABLE < ${DENSITY_COMPACT} → 紧凑 · 当前 ${compact ? '紧凑' : '常规'}`}>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4">
          <ul className="space-y-1.5 text-[12.5px] text-fg-2">
            {['多列卡片降列：4 列 → 3 列或 2 列，6 列 → 4 列', '表格隐藏次要列，或把次要列折叠进「详情」', '筛选栏允许换行，或把多余项收起到「更多筛选」', '间距收紧一档（如 24 → 16），字号不缩小'].map((t) => (
              <li key={t} className="flex gap-2">
                <Icon name="check" size={14} className="mt-0.5 shrink-0 text-accent" />
                {t}
              </li>
            ))}
          </ul>
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-fg-3">指标卡示例 · 每张跨 {kpi} 列（一行 {24 / kpi} 张）</div>
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
              {['销售额', '下载量', '新作者', '转化率'].map((k, i) => (
                <div key={k} className="min-w-0 rounded-md bg-surface-2 p-3" style={{ gridColumn: `span ${kpi} / span ${kpi}` }}>
                  <div className="truncate text-[11px] text-fg-3">{k}</div>
                  <div className="mono truncate text-[16px] font-medium">{['$12.4k', '3,982', '128', '4.6%'][i]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <div className="g-row" style={nn(8, 12, compact)}>
        {[
          { t: '宽度', items: ['列出所有写死像素宽度的布局再动手改', '模块宽度改为 <Span n> 或弹性宽度；嵌套子项加 min-width: 0', '按内容密度规则处理紧凑状态', '长文本省略号 + 提示，不撑破列'] },
          { t: '高度', items: ['以 1280×600 可视区域为最低保障', '弹窗、抽屉 max-height: 85vh，内部滚动，底栏固定', '表格表头吸顶；长表单操作栏吸底', '图表、整屏模块不写死高度，压缩页头'] },
          { t: '禁止', items: ['不用 zoom 或 transform: scale 整体缩放页面', '不随屏幕宽度缩小字号'] },
        ].map((b) => (
          <Panel key={b.t} title={`迁移检查 · ${b.t}`}>
            <ul className="space-y-1.5 text-[12.5px] text-fg-2">
              {b.items.map((t) => (
                <li key={t} className="flex gap-2">
                  <Icon name={b.t === '禁止' ? 'x' : 'check'} size={14} className={`mt-0.5 shrink-0 ${b.t === '禁止' ? 'text-danger' : 'text-success'}`} />
                  <span className="min-w-0">{t}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>

      <Panel title="自查尺寸" meta="除 < 1280 外不出现横向滚动条">
        <div style={{ ...cols(6, 3, compact), gap: 8 }}>
          {[
            [1280, 600],
            [1366, 768],
            [1440, 900],
            [1536, 864],
            [1920, 1080],
            [2560, 1440],
          ].map(([w, h]) => {
            const here = Math.abs(g.W - w) < 40
            return (
              <div key={w} className={`rounded-sm border px-3 py-2 ${here ? 'border-accent/60 bg-accent-soft' : 'border-line bg-surface-2'}`}>
                <div className="mono text-[13px] font-medium">
                  {w}×{h}
                </div>
                <div className="text-[10.5px] text-fg-3">{w < BP_MIN ? '锁定 · 横向滚动' : w < BP_COLLAPSE ? '覆盖式导航' : w > BP_WIDE ? '容器方案生效' : '推挤式导航'}</div>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}
