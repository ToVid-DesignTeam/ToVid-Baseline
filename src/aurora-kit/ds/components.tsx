import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Icon, Panel, Tag } from './ui'
import { cols, nn, useCompact } from './layout'
import { MediaCards } from './mediaCards'
import { AssetCards } from './assetCards'
import { ArrowRight, HelpCircle, Sparkles, Wand2, Palette, Type, Ruler, Square, Layers, MousePointerClick, TextCursorInput, LayoutGrid, Compass, Table2, FolderTree, Workflow, LogIn, Moon, Sun, PanelLeft, type LucideIcon } from './icons'
import { AuroraLogo } from './logo'
import { WxBean } from './iconsCustom'

/* ---------------- Buttons ---------------- */
const base = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap [&>svg]:shrink-0 font-semibold tracking-[-0.005em] rounded-sm transition-all duration-200 ease-[var(--ease-ui8)] outline-none select-none disabled:cursor-not-allowed active:scale-[.97] disabled:active:scale-100 focus-visible:ring-4'
const variants = {
  primary: 'bg-accent text-white hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] active:bg-accent-press focus-visible:ring-accent/35 disabled:bg-surface-3 disabled:text-fg-3 disabled:shadow-none',
  secondary: 'bg-surface-3 text-fg hover:bg-line-2 active:bg-line focus-visible:ring-fg/15 disabled:bg-surface-2 disabled:text-fg-3',
  outline: 'border border-white/15 text-fg hover:border-white/30 hover:bg-surface-2 active:bg-surface-3 focus-visible:ring-fg/15 disabled:border-white/8 disabled:text-fg-3 disabled:bg-transparent',
  ghost: 'text-fg-2 hover:text-fg hover:bg-surface-2 active:bg-surface-3 focus-visible:ring-fg/15 disabled:text-fg-3 disabled:bg-transparent',
  danger: 'bg-danger text-white hover:brightness-110 hover:shadow-[0_8px_24px_-6px_rgba(255,77,94,.55)] active:brightness-95 focus-visible:ring-danger/35 disabled:bg-surface-3 disabled:text-fg-3 disabled:shadow-none',
}
const sizes = { sm: 'h-8 px-3 text-[12px] rounded-xs', md: 'h-10 px-4 text-[13px]', lg: 'h-12 px-6 text-[14px]' }

export function Btn({ v = 'primary', s = 'md', children, className = '', ...rest }: { v?: keyof typeof variants; s?: keyof typeof sizes; children: ReactNode; className?: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`${base} ${variants[v]} ${sizes[s]} ${className}`} {...rest}>
      {children}
    </button>
  )
}

/** 积分（影豆）扣除按钮：名称 + 右侧消耗标签（影豆图标 WxBean + D-DIN 数字）；禁用时标签置灰、影豆去色。支持原生 button 属性（onClick 等） */
export function CreditBtn({ label, cost, v = 'primary', s = 'md', pill, disabled, className = '', title, ...rest }: { label: ReactNode; cost: number; v?: 'primary' | 'secondary'; s?: 'sm' | 'md'; pill?: boolean; disabled?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const chip = v === 'primary' && !disabled ? 'bg-black/20 text-white' : 'bg-surface-2 text-fg-2'
  return (
    <Btn v={v} s={s} disabled={disabled} title={title ?? `本次消耗 ${cost} 影豆`} className={`${pill ? '!rounded-full' : ''} ${s === 'sm' ? 'gap-1.5 pr-1' : 'gap-2.5 pr-1.5'} ${className}`} {...rest}>
      {label}
      <span className={`inline-flex items-center gap-1 ${pill ? 'rounded-full' : 'rounded-xs'} ${s === 'sm' ? 'h-6 px-1.5' : 'h-7 px-2'} ${chip}`}>
        <WxBean size={16} className={disabled ? 'opacity-50 grayscale' : ''} />
        <span className="num text-[13px] font-bold">{cost}</span>
      </span>
    </Btn>
  )
}

export function ExpandBtn({ icon, label, desc, tone = 'primary' }: { icon: ReactNode; label: string; desc?: string; tone?: 'primary' | 'secondary' }) {
  const c = tone === 'primary' ? 'bg-accent text-white hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] focus-visible:ring-accent/35' : 'bg-surface-3 text-fg hover:bg-line-2 focus-visible:ring-fg/15'
  return (
    <button aria-label={label} className={`group/x inline-flex h-10 shrink-0 items-center rounded-full whitespace-nowrap outline-none transition-all duration-300 ease-[var(--ease-ui8)] focus-visible:ring-4 active:scale-[.97] ${c}`}>
      <span className="grid size-10 shrink-0 place-items-center">{icon}</span>
      <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-[var(--ease-ui8)] group-hover/x:grid-cols-[1fr] group-focus-visible/x:grid-cols-[1fr]">
        <span className="overflow-hidden">
          <span className="flex items-baseline gap-2 pr-4 opacity-0 transition-opacity duration-200 group-hover/x:opacity-100 group-focus-visible/x:opacity-100">
            <span className="text-[13px] font-semibold">{label}</span>
            {desc && <span className="text-[12px] font-medium opacity-60">{desc}</span>}
          </span>
        </span>
      </span>
    </button>
  )
}

export function Buttons() {
  const compact = useCompact()
  const [count, setCount] = useState(0)
  const rows: { v: keyof typeof variants; label: string; desc: string; icon: string }[] = [
    { v: 'primary', label: '主按钮 Primary', desc: '购买、下载、提交 — 每屏仅一个', icon: 'cart' },
    { v: 'secondary', label: '次按钮 Secondary', desc: '预览、加入收藏等辅助行动', icon: 'eye' },
    { v: 'outline', label: '描边 Outline', desc: '筛选、次级导航行动', icon: 'sliders' },
    { v: 'ghost', label: '幽灵 Ghost', desc: '工具栏、低优先级行动', icon: 'plus' },
    { v: 'danger', label: '危险 Danger', desc: '删除、取消订阅等不可逆操作', icon: 'trash' },
  ]
  const states = [
    { name: '默认', cls: '' },
    { name: '悬停', cls: 'force-hover' },
    { name: '聚焦', cls: 'force-focus' },
    { name: '激活', cls: 'force-active' },
  ]
  const forced: Record<string, Record<string, string>> = {
    primary: { 'force-hover': '!bg-accent-hover shadow-[var(--shadow-glow)]', 'force-focus': 'ring-4 ring-accent/35', 'force-active': '!bg-accent-press scale-[.97]' },
    secondary: { 'force-hover': '!bg-line-2', 'force-focus': 'ring-4 ring-fg/15', 'force-active': '!bg-line scale-[.97]' },
    outline: { 'force-hover': '!border-fg-3 bg-surface-2', 'force-focus': 'ring-4 ring-fg/15', 'force-active': 'bg-surface-3 scale-[.97]' },
    ghost: { 'force-hover': 'bg-surface-2 !text-fg', 'force-focus': 'ring-4 ring-fg/15', 'force-active': 'bg-surface-3 scale-[.97]' },
    danger: { 'force-hover': 'brightness-110 shadow-[0_8px_24px_-6px_rgba(255,77,94,.55)]', 'force-focus': 'ring-4 ring-danger/35', 'force-active': 'brightness-95 scale-[.97]' },
  }
  return (
    <div className="g-sec">
      <Panel title="变体 × 状态矩阵" meta="前四列为静态快照，最后两列可实际交互（悬停 / Tab 聚焦 / 按下）" pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="text-[10px] font-semibold tracking-[0.06em] text-fg-3 uppercase">
                <th className="px-4 py-2 font-semibold">变体</th>
                {states.map((s) => (
                  <th key={s.name} className="px-2 py-2 font-semibold">{s.name}</th>
                ))}
                <th className="px-2 py-2 font-semibold">禁用</th>
                <th className="px-2 py-2 font-semibold text-accent">可交互 ●</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-t border-line">
              {rows.map((r) => (
                <tr key={r.v} className="hover:bg-surface-2/50">
                  <td className="px-4 py-3">
                    <div className="text-[13px] font-semibold">{r.label}</div>
                    <div className="text-[11px] text-fg-3">{r.desc}</div>
                  </td>
                  {states.map((s) => (
                    <td key={s.name} className="px-2 py-3">
                      <Btn v={r.v} tabIndex={-1} className={`pointer-events-none ${s.cls ? forced[r.v][s.cls] : ''}`}>
                        按钮
                      </Btn>
                    </td>
                  ))}
                  <td className="px-2 py-3">
                    <Btn v={r.v} disabled>
                      按钮
                    </Btn>
                  </td>
                  <td className="px-2 py-3">
                    <Btn v={r.v} onClick={() => setCount((c) => c + 1)}>
                      <Icon name={r.icon} size={15} />
                      点击
                    </Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[11px] text-fg-3">
          <span>悬停：提亮 + 紫色光晕 · 聚焦：4px 柔光环 · 激活：缩小至 97% 并加深</span>
          <span className="mono">点击次数：{count}</span>
        </div>
      </Panel>

      <div className="g-row" style={nn(8, 8, compact)}>
        <Panel title="尺寸" meta="32 / 40 / 48">
          <div className="flex flex-wrap items-center gap-2">
            <Btn s="sm">小号</Btn>
            <Btn s="md">中号</Btn>
            <Btn s="lg">大号</Btn>
          </div>
        </Panel>
        <Panel title="图标按钮" meta="方形 · 40">
          <div className="flex items-center gap-2">
            {['heart', 'cart', 'bell', 'download'].map((i) => (
              <button key={i} className="grid size-10 place-items-center rounded-sm bg-surface-2 text-fg-2 transition-all duration-200 hover:bg-surface-3 hover:text-fg focus-visible:ring-4 focus-visible:ring-fg/15 active:scale-[.94] outline-none">
                <Icon name={i} size={17} />
              </button>
            ))}
            <button className="grid size-10 place-items-center rounded-full bg-accent text-white transition-all duration-200 hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] active:scale-[.94]">
              <Icon name="plus" size={17} />
            </button>
          </div>
        </Panel>
        <Panel title="价格按钮" meta="商品行动按钮">
          <div className="flex gap-2">
            <button className="group flex h-10 items-center overflow-hidden rounded-sm bg-accent text-[13px] font-semibold text-white transition-all duration-200 hover:shadow-[var(--shadow-glow)] active:scale-[.97]">
              <span className="px-4">立即购买</span>
              <span className="flex h-full items-center bg-black/15 px-3 transition-colors group-hover:bg-black/25">$48</span>
            </button>
            <Btn v="outline">
              <Icon name="eye" size={15} />
              预览
            </Btn>
          </div>
        </Panel>
      </div>

      <div className="g-row" style={nn(8, 12, compact)}>
        <Panel title="胶囊按钮 · Pill" meta="rounded-full">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Btn className="!rounded-full">
                <Sparkles size={15} />
                开始创作
              </Btn>
              <Btn v="secondary" className="!rounded-full">次要胶囊</Btn>
              <Btn v="outline" className="!rounded-full">描边胶囊</Btn>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Btn s="sm" className="!rounded-full">小号</Btn>
              <Btn s="md" v="secondary" className="!rounded-full">中号</Btn>
              <Btn s="lg" v="outline" className="!rounded-full px-7">大号</Btn>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['全部', '视频', '图片', '音频'].map((t, i) => (
                <button key={t} className={`h-7 shrink-0 rounded-full px-3 text-[12px] font-semibold whitespace-nowrap transition-colors duration-200 ${i === 0 ? 'bg-fg text-bg' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </Panel>
        <Panel title="积分扣除按钮 · Credits" meta="名称 + 积分标签">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <CreditBtn label="生成视频" cost={20} />
              <CreditBtn label="高清重绘" cost={8} v="secondary" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CreditBtn label="生成" cost={4} pill s="sm" />
              <CreditBtn label="积分不足" cost={120} disabled />
            </div>
            <p className="text-[11.5px] text-fg-3">积分标签使用影豆图标（WxBean）+ D-DIN 数字；禁用时整体置灰、影豆去色，不展示单独的提示色。</p>
          </div>
        </Panel>
        <Panel title="悬浮展开介绍 · Expand" meta="悬停 / 聚焦展开">
          <div className="flex flex-col items-start gap-3">
            <div className="flex items-center gap-2">
              <ExpandBtn icon={<Wand2 size={17} />} label="一键成片" />
              <ExpandBtn icon={<HelpCircle size={17} />} label="使用帮助" tone="secondary" />
            </div>
            <ExpandBtn icon={<Sparkles size={17} />} label="AI 扩写" desc="将一句话扩写为完整分镜脚本" tone="secondary" />
            <p className="text-[11.5px] text-fg-3">默认仅显示图标；悬停时宽度平滑展开显示名称和说明，适合工具栏与悬浮操作。</p>
          </div>
        </Panel>
      </div>
      <Panel title="强制规则 · 不折行" meta="所有按钮">
        <div className="flex flex-wrap items-center gap-6">
          <ul className="space-y-1 text-[12.5px] text-fg-2">
            <li>• 任何情况下，按钮内的文字与图标都保持单行（white-space: nowrap），图标不被压缩。</li>
            <li>• 按钮自身不参与 flex 收缩；空间不足时由外层容器换行或滚动，而不是让按钮内容折行。</li>
            <li>• 已作为全局基础样式作用于所有 button 元素。</li>
          </ul>
          <div className="flex w-40 gap-2 overflow-x-auto rounded-sm border border-dashed border-line-2 p-2">
            <Btn s="sm">
              <ArrowRight size={14} />
              窄容器中的长按钮名称
            </Btn>
          </div>
        </div>
      </Panel>
    </div>
  )
}

/* ---------------- Cards ---------------- */
function Preview({ kind }: { kind: number }) {
  const bgs = [
    'linear-gradient(135deg,#8261FF 0%,#3D7BFF 100%)',
    'linear-gradient(120deg,#FFB547 0%,#FF5FA2 100%)',
    'linear-gradient(135deg,#2FC77E 0%,#3D7BFF 100%)',
    'linear-gradient(160deg,#26262C 0%,#16161A 100%)',
  ]
  return (
    <div className="absolute inset-0 p-4 transition-transform duration-500 ease-[var(--ease-ui8)] group-hover:scale-[1.04]" style={{ background: bgs[kind] }}>
      <div className="grid h-full grid-cols-3 gap-2 opacity-90">
        <div className="col-span-2 rounded-sm bg-white/90 p-2 shadow-lg">
          <div className="h-1.5 w-10 rounded-xs bg-black/20" />
          <div className="mt-2 h-8 rounded-xs bg-black/10" />
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            <div className="h-5 rounded-xs bg-black/10" />
            <div className="h-5 rounded-xs bg-black/10" />
            <div className="h-5 rounded-xs" style={{ background: kind === 3 ? '#8261FF' : '#0E0E11' }} />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-1/2 rounded-sm bg-[#0E0E11]/80" />
          <div className="h-[calc(50%-8px)] rounded-sm bg-white/60" />
        </div>
      </div>
    </div>
  )
}

export function ResourceCard({ i, title, author, price, cat, tag }: { i: number; title: string; author: string; price: string; cat: string; tag?: ReactNode }) {
  const [fav, setFav] = useState(false)
  return (
    <div className="group cursor-pointer">
      <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-2 transition-all duration-300 ease-[var(--ease-ui8)] group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-3)]">
        <Preview kind={i} />
        {tag && <div className="absolute top-3 left-3">{tag}</div>}
        <div className="absolute inset-x-0 bottom-0 flex translate-y-2 gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <button className="h-8 flex-1 rounded-xs bg-white text-[12px] font-semibold text-[#0E0E11] transition-transform active:scale-95">预览</button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              setFav((f) => !f)
            }}
            className={`grid size-8 place-items-center rounded-xs backdrop-blur transition-colors ${fav ? 'bg-pink text-white' : 'bg-white/20 text-white hover:bg-white/30'}`}
          >
            <Icon name="heart" size={14} className={fav ? 'fill-current' : ''} />
          </button>
        </div>
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold tracking-[-0.005em] transition-colors group-hover:text-accent">{title}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-fg-2">
            <span className="size-4 rounded-full" style={{ background: 'linear-gradient(135deg,#FF5FA2,#8261FF)' }} />
            {author}
            <span className="text-fg-3">·</span>
            <span className="text-fg">{cat}</span>
          </div>
        </div>
        <span className={`shrink-0 rounded-xs px-2 py-1 text-[12px] font-bold ${price === '免费' ? '' : 'num text-[13px]'} ${price === '免费' ? 'bg-success/15 text-success' : 'bg-surface-3'}`}>{price}</span>
      </div>
    </div>
  )
}

export function TaskCard({ title, status, tone, progress, due, items }: { title: string; status: string; tone: 'accent' | 'warning' | 'success'; progress: number; due: string; items: [string, boolean][] }) {
  const [list, setList] = useState(items)
  const done = list.filter((x) => x[1]).length
  const p = Math.round((done / list.length) * 100) || progress
  return (
    <div className="rounded-lg bg-surface p-4 transition-all duration-300 hover:border-line-2 hover:shadow-[var(--shadow-3)]">
      <div className="flex items-center justify-between">
        <Tag tone={tone}>{status}</Tag>
        <span className="flex items-center gap-1 text-[11px] text-fg-3">
          <Icon name="clock" size={12} />
          {due}
        </span>
      </div>
      <div className="mt-2.5 text-[14px] font-semibold tracking-[-0.01em]">{title}</div>
      <div className="mt-3 space-y-1.5">
        {list.map(([t, d], idx) => (
          <button key={t} onClick={() => setList((l) => l.map((x, j) => (j === idx ? [x[0], !x[1]] : x)))} className="flex w-full items-center gap-2 text-left text-[12.5px]">
            <span className={`grid size-4 place-items-center rounded-xs border-[1.5px] transition-all duration-200 ${d ? 'border-accent bg-accent' : 'border-line-2'}`}>{d && <Icon name="check" size={10} stroke={3} className="text-white" />}</span>
            <span className={`transition-colors ${d ? 'text-fg-3 line-through' : 'text-fg-2'}`}>{t}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full transition-all duration-500 ease-[var(--ease-ui8)]" style={{ width: `${p}%`, background: 'linear-gradient(90deg,#8261FF,#3D7BFF)' }} />
        </div>
        <span className="num text-[12px] font-semibold text-fg-2">{p}%</span>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
        <div className="flex -space-x-1.5">
          {['#8261FF', '#FF5FA2', '#3D7BFF'].map((c) => (
            <span key={c} className="size-6 rounded-full border-2 border-surface" style={{ background: c }} />
          ))}
        </div>
        <span className="text-[11px] text-fg-3">{done}/{list.length} 项任务</span>
      </div>
    </div>
  )
}

export function Cards() {
  const compact = useCompact()
  return (
    <div className="g-sec">
      <Panel title="资源卡片 · Product" meta="圆角 12 · 4:3 预览图 · 悬停抬升">
        <div style={cols(4, 4, compact)}>
          <ResourceCard i={0} title="星云数据看板 UI 套件" author="Pixsellz" cat="UI 套件" price="$48" tag={<Tag tone="pink">热门</Tag>} />
          <ResourceCard i={1} title="暖阳 3D 插画合集" author="Craftwork" cat="3D 素材" price="$29" />
          <ResourceCard i={2} title="记账移动应用模板" author="Aurora 团队" cat="移动端" price="免费" tag={<Tag tone="success">免费</Tag>} />
          <ResourceCard i={3} title="黑曜石线框图套件" author="Orbit" cat="线框图" price="$64" tag={<span className="rounded-xs px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ background: 'linear-gradient(135deg,#8261FF,#3D7BFF)' }}>全站会员</span>} />
        </div>
      </Panel>
      <div className="g-row" style={nn(8, 8, compact)}>
        <Panel title="信息卡片 · Info" meta="数据 / 推广">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[['销售额', '$12,480', '+12.4%', true], ['下载量', '3,982', '-2.1%', false]].map(([k, v, d, up]) => (
                <div key={k as string} className="rounded-md bg-surface-2 p-3 transition-colors hover:border-line-2">
                  <div className="text-[11px] font-semibold tracking-[0.06em] text-fg-3 uppercase">{k}</div>
                  <div className="num mt-1 text-[24px] leading-tight font-bold">{v}</div>
                  <div className={`num text-[12px] font-semibold ${up ? 'text-success' : 'text-danger'}`}>{d}</div>
                </div>
              ))}
            </div>
            <div className="relative overflow-hidden rounded-md p-4" style={{ background: 'linear-gradient(135deg,#8261FF 0%,#3D7BFF 100%)' }}>
              <div className="absolute -top-8 -right-6 size-28 rounded-full bg-white/15 blur-sm" />
              <div className="relative text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">全站会员通行证</div>
              <div className="relative mt-1 text-[16px] font-bold text-white">12,000+ 资源，一次解锁</div>
              <button className="relative mt-3 h-8 rounded-xs bg-white px-3 text-[12px] font-semibold text-[#0E0E11] transition-transform hover:scale-[1.03] active:scale-95">立即开通</button>
            </div>
          </div>
        </Panel>
        <TaskCard title="审核第三季度投稿作品" status="审核中" tone="accent" progress={0} due="10月24日" items={[['检查预览图分辨率', true], ['验证 Figma 文件结构', false], ['确认商业授权', false]]} />
        <TaskCard title="发布星云 UI 套件 v2" status="即将到期" tone="warning" progress={0} due="今天" items={[['更新更新日志', true], ['上传 .fig 源文件', true], ['设置折扣价', false], ['通知购买用户', false]]} />
      </div>
      <div className="g-row" style={nn(6, 12, compact)}>
        <StorageMini />
        <StorageDetail />
        <StorageRing />
        <StorageAlert />
      </div>
      <MediaCards />
      <AssetCards />
    </div>
  )
}

/* ---------------- 空间使用 ---------------- */
const storageCats = [
  { k: '视频', v: 38.6, c: '#8261FF' },
  { k: '图片', v: 21.4, c: '#3D7BFF' },
  { k: '音频', v: 8.2, c: '#22C3A6' },
  { k: '数字人', v: 6.9, c: '#FF8A3D' },
  { k: '其他', v: 3.1, c: '#6B6B80' },
]
const TOTAL = 100

export function StorageMini() {
  const used = 42.8
  return (
    <Panel title="空间使用 · 简洁" meta="数字 + 进度条">
      <div className="flex items-baseline justify-between">
        <span className="num text-[22px] leading-none font-bold">{used} <span className="text-[13px] font-normal text-fg-3">GB</span></span>
        <span className="num text-[13px] text-fg-3">/ {TOTAL} GB</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-[var(--ease-ui8)]" style={{ width: `${(used / TOTAL) * 100}%` }} />
      </div>
    </Panel>
  )
}

export function StorageDetail() {
  const used = storageCats.reduce((a, b) => a + b.v, 0)
  return (
    <Panel title="空间使用 · 明细" meta="分类堆叠条">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[12px] text-fg-3">已使用</div>
          <div className="mt-0.5 flex items-baseline gap-1">
            <span className="num text-[28px] leading-none font-bold">{used.toFixed(1)}</span>
            <span className="num text-[13px] text-fg-3">/ {TOTAL} GB</span>
          </div>
        </div>
        <span className="num rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-semibold text-accent">{Math.round((used / TOTAL) * 100)}%</span>
      </div>
      <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full bg-surface-3">
        {storageCats.map((c) => (
          <div key={c.k} title={`${c.k} ${c.v} GB`} className="h-full transition-[width] duration-700 ease-[var(--ease-ui8)] first:rounded-l-full" style={{ width: `${(c.v / TOTAL) * 100}%`, background: c.c }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {storageCats.map((c) => (
          <li key={c.k} className="flex items-center gap-2.5 text-[13px]">
            <span className="size-2 shrink-0 rounded-full" style={{ background: c.c }} />
            <span className="flex-1 text-fg-2">{c.k}</span>
            <span className="num font-semibold">{c.v} GB</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function StorageRing() {
  const used = 78.2
  const pct = used / TOTAL
  const R = 52
  const C = 2 * Math.PI * R
  return (
    <Panel title="空间使用 · 仪表" meta="环形进度">
      <div className="flex items-center gap-5">
        <div className="relative size-[132px] shrink-0">
          <svg viewBox="0 0 132 132" className="size-full -rotate-90">
            <defs>
              <linearGradient id="st-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#8261FF" />
                <stop offset="1" stopColor="#3D7BFF" />
              </linearGradient>
            </defs>
            <circle cx="66" cy="66" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="10" />
            <circle cx="66" cy="66" r={R} fill="none" stroke="url(#st-grad)" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} className="transition-[stroke-dashoffset] duration-700" />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="num text-[26px] leading-none font-bold">{Math.round(pct * 100)}<span className="text-[14px]">%</span></div>
              <div className="mt-1 text-[11px] text-fg-3">已使用</div>
            </div>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          {[['已用', `${used} GB`], ['剩余', `${(TOTAL - used).toFixed(1)} GB`], ['总容量', `${TOTAL} GB`]].map(([k, v]) => (
            <div key={k}>
              <div className="text-[12px] text-fg-3">{k}</div>
              <div className="num text-[16px] font-semibold">{v}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-md bg-surface-2 px-3 py-2.5 text-[12px]">
        <span className="text-fg-3">专业版 · 下次续费 11月02日</span>
        <button className="font-semibold text-accent hover:underline">管理</button>
      </div>
    </Panel>
  )
}

export function StorageAlert() {
  const used = 96.4
  return (
    <Panel title="空间使用 · 告警" meta="≥ 90% 警示">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-danger/15 text-danger">
          <Icon name="alert" size={18} />
        </span>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold">存储空间即将用尽</div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-fg-3">剩余空间不足 4 GB，新上传与生成任务可能失败。</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex justify-between text-[12px]">
          <span className="text-fg-3">已使用</span>
          <span className="num font-semibold"><span className="text-danger">{used}</span> / {TOTAL} GB</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full" style={{ width: `${used}%`, background: 'linear-gradient(90deg,#FF8A3D,#FF4D5E)' }} />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Btn v="secondary" s="sm">清理空间</Btn>
        <Btn s="sm">扩容至 1 TB</Btn>
      </div>
    </Panel>
  )
}

/* ---------------- Navigation ---------------- */
export function Navigation() {
  const compact = useCompact()
  const [nav, setNav] = useState('浏览')
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(3)
  const [q, setQ] = useState('')
  const [focused, setFocused] = useState(false)
  const tabs = ['全部', 'UI 套件', '代码模板', '线框图', '插画', '字体']
  const suggestions = ['数据看板 UI 套件', '深色模式模板', '作品集展示', '设计系统', '社交应用', '3D 图标'].filter((s) => s.toLowerCase().includes(q.toLowerCase()))
  const total = 12
  const pages = [1, 2, 3, 4, 5, '…', total]

  return (
    <div className="g-sec">
      <Panel title="顶部应用栏 · App bar" meta="高 64 · 毛玻璃 · 吸顶" pad={false}>
        <div className="relative overflow-visible rounded-b-lg" style={{ background: 'radial-gradient(50% 120% at 30% 0%, rgba(130,97,255,.25), transparent 70%)' }}>
          <div className="flex h-16 items-center gap-4 border-b border-line bg-[var(--glass)] px-4 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-[17px] font-extrabold tracking-[-0.04em]">
              <span className="grid size-7 place-items-center rounded-sm text-[11px] text-white" style={{ background: 'linear-gradient(135deg,#8261FF,#3D7BFF)' }}>8</span>
              Aurora
            </div>
            <nav className="flex items-center gap-0.5 rounded-full bg-surface-2 p-1">
              {['浏览', '精选', '免费资源', '全站会员'].map((n) => (
                <button key={n} onClick={() => setNav(n)} className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 ${nav === n ? 'bg-surface-3 text-fg shadow-[var(--shadow-1)]' : 'text-fg-2 hover:text-fg'}`}>
                  {n}
                </button>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1.5">
              <button className="relative grid size-9 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
                <Icon name="bell" size={17} />
                <span className="absolute top-2 right-2 size-2 rounded-full border-2 border-surface bg-pink" />
              </button>
              <button className="grid size-9 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
                <Icon name="cart" size={17} />
              </button>
              <Btn s="sm" className="ml-1">登录</Btn>
            </div>
          </div>
        </div>
      </Panel>

      <div className="g-row" style={nn(12, 12, compact)}>
        <Panel title="搜索框 · Search" meta="⌘K · 搜索建议">
          <div className="relative">
            <div className={`flex h-11 items-center gap-2 rounded-sm border bg-surface-2 px-3 transition-all duration-200 ${focused ? 'border-accent ring-4 ring-accent/20' : 'border-line-2 hover:border-fg-3'}`}>
              <Icon name="search" size={16} className={focused ? 'text-accent' : 'text-fg-3'} />
              <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 120)} placeholder="搜索 12,000+ 款设计资源" className="flex-1 bg-transparent text-[13px] font-medium outline-none placeholder:text-fg-3" />
              {q ? (
                <button onClick={() => setQ('')} className="grid size-5 place-items-center rounded-xs bg-surface-3 text-fg-2">
                  <Icon name="x" size={11} />
                </button>
              ) : (
                <kbd className="mono rounded-xs border border-line-2 px-1.5 text-[10px] text-fg-3">⌘K</kbd>
              )}
            </div>
            {focused && (
              <div className="anim-fade-up absolute top-13 right-0 left-0 z-20 rounded-md border border-line-2 bg-surface p-1 shadow-[var(--shadow-4)]">
                <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold tracking-[0.06em] text-fg-3 uppercase">搜索建议</div>
                {suggestions.length ? (
                  suggestions.map((s) => (
                    <button key={s} onMouseDown={() => setQ(s)} className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors hover:bg-surface-2">
                      <Icon name="search" size={13} className="text-fg-3" />
                      {s}
                    </button>
                  ))
                ) : (
                  <div className="px-2.5 py-2 text-[12px] text-fg-3">没有找到“{q}”相关结果</div>
                )}
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {['数据看板', '移动端', '落地页', '图标'].map((t) => (
              <button key={t} onClick={() => setQ(t)} className="rounded-xs px-2.5 py-1 text-[12px] font-medium text-fg-2 transition-colors hover:border-line-2 hover:bg-surface-2 hover:text-fg">
                {t}
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="面包屑 · Breadcrumb" meta="13px · 箭头 12">
          <div className="space-y-3">
            <nav className="flex items-center gap-1.5 text-[13px] font-medium">
              {['首页', 'UI 套件', '数据看板'].map((c) => (
                <span key={c} className="flex items-center gap-1.5">
                  <a href="#" onClick={(e) => e.preventDefault()} className="text-fg-2 transition-colors hover:text-fg">
                    {c === '首页' ? <Icon name="home" size={14} /> : c}
                  </a>
                  <Icon name="chevR" size={12} className="text-fg-3" />
                </span>
              ))}
              <span className="text-fg">星云 UI 套件</span>
            </nav>
            <nav className="flex w-fit items-center gap-1 rounded-full bg-surface-2 px-1 py-1 text-[12px] font-semibold">
              {['商品', '移动端', '金融科技'].map((c, i, a) => (
                <span key={c} className="flex items-center gap-1">
                  <a href="#" onClick={(e) => e.preventDefault()} className={`rounded-full px-2.5 py-1 transition-colors ${i === a.length - 1 ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:text-fg'}`}>
                    {c}
                  </a>
                  {i < a.length - 1 && <span className="text-fg-3">/</span>}
                </span>
              ))}
            </nav>
          </div>
        </Panel>
      </div>

      <Panel title="侧边导航 · Side nav" meta="展开 240 · 折叠 64 · 分组 + 图标" pad={false}>
        <SideNav />
      </Panel>

      <Panel title="选项卡 · Tabs" meta="下划线 · 胶囊 · 分段">
        <div className="space-y-4">
          <div className="relative flex gap-5 border-b border-line">
            {tabs.map((t, i) => (
              <button key={t} onClick={() => setTab(i)} className={`relative pb-2.5 text-[13px] font-semibold transition-colors duration-200 ${tab === i ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
                {t}
                <span className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-accent transition-transform duration-300 ease-[var(--ease-ui8)] ${tab === i ? 'scale-x-100' : 'scale-x-0'}`} />
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t, i) => (
              <button key={t} onClick={() => setTab(i)} className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-200 ${tab === i ? 'bg-fg text-bg' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="relative inline-grid grid-cols-3 rounded-sm bg-surface-2 p-1">
            <span className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-xs bg-surface-3 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)]" style={{ transform: `translateX(${(tab % 3) * 100}%)` }} />
            {['最热', '最新', '价格'].map((t, i) => (
              <button key={t} onClick={() => setTab(i)} className={`relative z-10 px-5 py-1.5 text-[12px] font-semibold transition-colors ${tab % 3 === i ? 'text-fg' : 'text-fg-3'}`}>
                {t}
              </button>
            ))}
          </div>
          <div key={tab} className="anim-fade-up text-[12px] text-fg-2">
            当前：<span className="font-semibold text-fg">{tabs[tab]}</span> · 显示 {(tab + 1) * 214} 个资源
          </div>
        </div>
      </Panel>

      <Panel title="分页 · Pagination" meta="36 方形 · 圆角 8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="grid size-9 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-35">
              <Icon name="chevL" size={15} />
            </button>
            {pages.map((p, i) =>
              p === '…' ? (
                <span key={i} className="w-9 text-center text-fg-3">…</span>
              ) : (
                <button key={i} onClick={() => setPage(p as number)} className={`num size-9 rounded-sm text-[14px] font-semibold transition-all duration-200 ${page === p ? 'bg-accent text-white shadow-[var(--shadow-glow)]' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}>
                  {p}
                </button>
              ),
            )}
            <button disabled={page === total} onClick={() => setPage((p) => p + 1)} className="grid size-9 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-35">
              <Icon name="chevR" size={15} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-fg-2">
              第 <b className="text-fg">{page}</b> / {total} 页
            </span>
            <Btn v="secondary" s="sm" onClick={() => setPage((p) => Math.min(total, p + 1))}>
              加载更多
            </Btn>
          </div>
        </div>
      </Panel>
    </div>
  )
}

/* ---------------- Side nav（与演示原型左侧导航一致） ---------------- */
const sideGroups: { label: string; items: { label: string; en: string; icon: LucideIcon }[] }[] = [
  { label: '基础 · Foundations', items: [
    { label: '色彩', en: 'Color', icon: Palette },
    { label: '字体', en: 'Type', icon: Type },
    { label: '间距', en: 'Spacing', icon: Ruler },
    { label: '圆角', en: 'Radius', icon: Square },
    { label: '阴影', en: 'Shadow', icon: Layers },
  ] },
  { label: '组件 · Components', items: [
    { label: '按钮', en: 'Button', icon: MousePointerClick },
    { label: '表单', en: 'Form', icon: TextCursorInput },
    { label: '卡片', en: 'Card', icon: LayoutGrid },
    { label: '导航', en: 'Navigation', icon: Compass },
    { label: '表格', en: 'Table', icon: Table2 },
    { label: '目录树', en: 'Tree', icon: FolderTree },
  ] },
  { label: '界面 · Screens', items: [
    { label: '工作流画布', en: 'Canvas', icon: Workflow },
    { label: '登录', en: 'Login', icon: LogIn },
  ] },
]

export function SideNav() {
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState('导航')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null)
  const show = (label: string) => (e: React.MouseEvent<HTMLElement>) => {
    if (open) return
    const box = e.currentTarget.closest('[data-sidenav]')!.getBoundingClientRect()
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ label, top: r.top - box.top + r.height / 2 })
  }
  const hide = () => setTip(null)
  return (
    <div className="flex h-[560px] overflow-hidden rounded-b-lg bg-bg">
      <div data-sidenav className="group/nav relative flex h-full shrink-0 flex-col bg-surface transition-[width] duration-300 ease-[var(--ease-ui8)]" style={{ width: open ? 240 : 64 }}>
        <div className={`flex h-14 shrink-0 items-center border-b border-line ${open ? 'gap-2 pr-3 pl-4' : 'justify-center'}`}>
          {open ? (
            <AuroraLogo size={32} />
          ) : (
            <button onClick={() => { hide(); setOpen(true) }} onMouseEnter={show('展开导航')} onMouseLeave={hide} aria-label="展开导航" className="group/logo relative grid size-10 place-items-center rounded-sm transition-colors hover:bg-surface-2">
              <span className="grid place-items-center transition-opacity duration-200 ease-[var(--ease-ui8)] group-hover/logo:opacity-0"><AuroraLogo size={32} /></span>
              <span className="absolute inset-0 grid place-items-center text-fg-2 opacity-0 transition-opacity duration-200 ease-[var(--ease-ui8)] group-hover/logo:opacity-100"><PanelLeft size={16} /></span>
            </button>
          )}
          {open && <div className="min-w-0 flex-1 truncate text-[14px] font-extrabold tracking-[-0.03em]">Aurora UI</div>}
          {open && (
            <button onClick={() => { hide(); setOpen(false) }} aria-label="收起导航" className="grid size-8 shrink-0 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
              <PanelLeft size={15} />
            </button>
          )}
        </div>
        <nav className={`flex-1 overflow-x-hidden overflow-y-auto ${open ? 'p-2' : 'px-3 py-2'}`}>
          {sideGroups.map((grp, gi) => (
            <div key={grp.label} className="mb-3">
              {open ? (
                <div className="truncate px-2.5 pt-2 pb-1.5 text-[12px] font-semibold tracking-[0.06em] text-fg-3 uppercase">{grp.label}</div>
              ) : (
                gi > 0 && <div className="mx-auto my-2 h-px w-6 bg-line" />
              )}
              {grp.items.map(({ label, en, icon: I }) => {
                const on = label === active
                return (
                  <button key={label} onClick={() => setActive(label)} onMouseEnter={show(label)} onMouseLeave={hide} aria-label={label}
                    className={`group relative flex items-center rounded-sm text-left text-[13px] font-semibold transition-all duration-200 ease-[var(--ease-ui8)] ${open ? 'h-10 w-full gap-2.5 px-2.5' : 'size-10 justify-center'} mb-0.5 last:mb-0 ${on ? 'bg-[var(--nav-active)] text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}>
                    {on && <span className="absolute top-2 bottom-2 left-0 w-[2px] rounded-r-full bg-accent" />}
                    <I size={open ? 15 : 17} className={on ? 'text-accent' : 'text-fg-3 transition-colors group-hover:text-fg-2'} />
                    {open && (
                      <>
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        <span className={`shrink-0 text-[10.5px] font-medium ${on ? 'text-accent' : 'text-fg-3'}`}>{en}</span>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
        <div className={`shrink-0 border-t border-line ${open ? 'p-3' : 'flex justify-center px-3 py-3'}`}>
          {open ? (
            <div className="flex rounded-sm bg-surface-2 p-1">
              {(['dark', 'light'] as const).map((t) => (
                <button key={t} onClick={() => setTheme(t)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xs py-1.5 text-[12px] font-semibold transition-all duration-200 ${theme === t ? 'bg-surface-3 text-fg shadow-[var(--shadow-1)]' : 'text-fg-3 hover:text-fg-2'}`}>
                  {t === 'dark' ? <Moon size={13} /> : <Sun size={13} />}
                  {t === 'dark' ? '深色' : '浅色'}
                </button>
              ))}
            </div>
          ) : (
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} onMouseEnter={show(theme === 'dark' ? '切换浅色' : '切换深色')} onMouseLeave={hide} className="grid size-10 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
              {theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
          )}
        </div>
        {tip && !open && (
          <div className="anim-fade-up pointer-events-none absolute left-[72px] z-20 -translate-y-1/2 rounded-xs bg-surface-3 px-2 py-1 text-[12px] font-semibold whitespace-nowrap text-fg shadow-[var(--shadow-3)]" style={{ top: tip.top }}>
            {tip.label}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-6">
        <div className="text-[12px] text-fg-3">当前页面</div>
        <div key={active} className="anim-fade-up text-[22px] font-bold tracking-[-0.02em]">{active}</div>
        <p className="max-w-[420px] text-[12.5px] leading-relaxed text-fg-3">与演示原型左侧导航一致：顶部 Logo + 收起按钮，分组标题 + 图标 + 中英文标签，选中项显示 2px 强调色指示条；折叠为 64px 后仅保留图标，鼠标移入显示提示，收起按钮悬浮于右缘；底部为主题切换。</p>
        <div className="mt-auto flex gap-2">
          <Btn v="secondary" s="sm" onClick={() => setOpen(!open)}>{open ? '折叠为 64' : '展开为 240'}</Btn>
        </div>
      </div>
    </div>
  )
}
