import { useState, type MouseEvent, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Eye, FileText, WxProductLibrary, X } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { PreviewModal } from '@/pages/assets/Modals'
import type { Asset } from '@/pages/assets/store'
import { fmtSize } from '@/pages/assets/UploadMaterialModal'

const KB = 1024
const MB = 1024 * KB

/** 商品附件：商品库条目未上传附件时，演示用默认资料包（主图 / 卖点说明 / 规格参数 / 详情页素材） */
const docsOf = (p: Asset) =>
  p.docs?.length
    ? p.docs
    : [
        { name: `${p.name}-主图.jpg`, size: 2.3 * MB },
        { name: '商品卖点说明.pdf', size: 860 * KB },
        { name: '规格参数表.xlsx', size: 128 * KB },
        { name: '详情页素材.zip', size: 5.6 * MB },
      ]
const photosOf = (p: Asset) => (p.photos?.length ? p.photos.map((x) => x.src) : p.src ? [p.src] : [])
const tagsOf = (p: Asset) => [p.brand, p.category?.[1], p.crowd].filter((t): t is string => !!t)
const descOf = (p: Asset) => p.desc ?? [p.category?.join(' · '), p.crowd && `适合${p.crowd}`].filter(Boolean).join('，')

/**
 * 选择商品卡片（.rw-product，横向长条）：
 * 初始 — 虚线框居中「商品图标 + 选择商品 + 说明」，点击打开商品库选择；
 * 已选 — 左侧商品图（左右切换）、中间名称 / 标签 / 描述、右侧竖分割线 + 附件列表（眼睛预览 · 文件名 · 大小）；
 *   点击卡片任意区域重新打开商品选择，悬停时右上角浮出 × 取消选择（卡片内的切换 / 预览按钮不触发重新选择）。
 */
export function ProductCard({
  value,
  onChange,
  picker,
  compact = false,
}: {
  value: Asset | null
  onChange: (p: Asset | null) => void
  compact?: boolean
  /** 自定义商品选择弹窗（缺省使用全站通用的 MaterialPickerModal） */
  picker?: (opts: { open: boolean; value: Asset | null; onClose: () => void; onPick: (p: Asset) => void }) => ReactNode
}) {
  const [picking, setPicking] = useState(false)
  const [preview, setPreview] = useState<Asset | null>(null)
  return (
    <>
      {value ? (
        <Selected key={value.id} p={value} compact={compact} onChange={() => setPicking(true)} onClear={() => onChange(null)} onPreview={() => setPreview(value)} />
      ) : (
        <button
          type="button"
          onClick={() => setPicking(true)}
          className={`rw-product group flex w-full items-center rounded-lg border border-dashed border-accent/45 bg-surface-2 px-6 text-center outline-none transition-colors duration-200 hover:border-accent hover:bg-accent-soft/40 focus-visible:ring-2 focus-visible:ring-accent/40 ${compact ? 'justify-center gap-2 py-6' : 'flex-col py-7'}`}
        >
          <WxProductLibrary size={compact ? 24 : 28} className="text-accent transition-transform duration-200 ease-[var(--ease-ui8)] group-hover:-translate-y-0.5" />
          <span className={compact ? 'text-sm font-semibold text-fg' : 'mt-3 text-[16px] font-semibold text-fg'}>选择商品</span>
          <span className={compact ? 'ml-1 text-sm text-fg-2' : 'mt-2 text-[13px] text-fg-3'}>从商品库选择商品，脚本将根据商品进行创作</span>
        </button>
      )}
      {picker ? (
        picker({
          open: picking,
          value,
          onClose: () => setPicking(false),
          onPick: (p) => {
            setPicking(false)
            onChange(p)
          },
        })
      ) : (
        /* 选择器不会自行关闭：单选回调里显式关闭并取首项 */
        <MaterialPickerModal
          open={picking}
          onClose={() => setPicking(false)}
          kind="product"
          root="product"
          title="选择商品"
          onPick={(list) => {
            setPicking(false)
            if (list[0]) onChange(list[0])
          }}
        />
      )}
      <PreviewModal a={preview} onClose={() => setPreview(null)} />
    </>
  )
}

function Selected({ p, compact, onChange, onClear, onPreview }: { p: Asset; compact: boolean; onChange: () => void; onClear: () => void; onPreview: () => void }) {
  const photos = photosOf(p)
  const [i, setI] = useState(0)
  const n = photos.length
  const go = (d: number) => setI((x) => (x + d + n) % n)
  /** 卡片内按钮只执行自身操作，不冒泡触发重新选择 */
  const own = (f: () => void) => (e: MouseEvent) => (e.stopPropagation(), f())
  const arrow = 'grid size-8 shrink-0 place-items-center rounded-full bg-surface text-fg-2 ring-1 ring-line-2 transition-colors hover:text-fg hover:ring-fg-3 disabled:pointer-events-none disabled:opacity-35'
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`已选商品：${p.name}，点击重新选择`}
      onClick={onChange}
      onKeyDown={(e) => e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onChange())}
      className="rw-product group anim-fade-up relative flex cursor-pointer items-center gap-5 rounded-lg border border-dashed border-line-2 bg-surface-2 py-3 pr-5 pl-3 outline-none transition-colors duration-200 hover:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      {/* 取消选择：悬停（或键盘聚焦）时浮现于卡片右上角 */}
      <button
        type="button"
        onClick={own(onClear)}
        aria-label="取消选择商品"
        title="取消选择"
        className="absolute -top-2.5 -right-2.5 z-10 grid size-6 place-items-center rounded-full bg-surface-3 text-fg-2 opacity-0 shadow-[var(--shadow-2)] ring-1 ring-line-2 transition-[opacity,color,background-color,scale] duration-200 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 hover:scale-110 hover:bg-danger hover:text-white hover:ring-danger focus-visible:opacity-100"
      >
        <X size={13} strokeWidth={2.5} />
      </button>
      {/* 商品图：多张时左右切换 */}
      <div className="flex shrink-0 items-center gap-2.5">
        <button type="button" onClick={own(() => go(-1))} disabled={n < 2} aria-label="上一张商品图" className={arrow}>
          <ChevronLeft size={16} />
        </button>
        <div className={`relative overflow-hidden rounded-md bg-surface-3 ring-1 ring-line ${compact ? 'size-24' : 'size-[132px]'}`}>
          {photos[i] && <img key={photos[i]} src={photos[i]} alt={p.name} className="anim-fade-up size-full object-cover" />}
          {n > 1 && <span className="num absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-1.5 text-[11px] leading-[18px] text-white backdrop-blur-sm">{i + 1}/{n}</span>}
        </div>
        <button type="button" onClick={own(() => go(1))} disabled={n < 2} aria-label="下一张商品图" className={arrow}>
          <ChevronRight size={16} />
        </button>
      </div>

      {/* 商品信息 */}
      <div className="min-w-0 flex-1">
        <h4 className="truncate text-[17px] font-semibold text-fg" title={p.name}>
          {p.name}
        </h4>
        <div className={`flex h-8 flex-wrap gap-2 overflow-hidden ${compact ? 'mt-1' : 'mt-3'}`}>
          {tagsOf(p).map((t) => (
            <span key={t} className="flex h-8 max-w-full items-center truncate rounded-sm bg-surface-3 px-3 text-[13px] text-fg-2">
              {t}
            </span>
          ))}
        </div>
        <p className={`truncate text-[13px] text-fg-3 ${compact ? 'mt-1' : 'mt-3'}`} title={descOf(p)}>
          {descOf(p)}
        </p>
      </div>

      {/* 商品附件 */}
      <span aria-hidden className="w-px self-stretch bg-line" />
      <ul aria-label="商品附件" className={`flex w-[252px] shrink-0 flex-col gap-1.5 ${compact ? 'scroll-hover max-h-24 overflow-y-auto' : ''}`}>
        {docsOf(p).map((d) => (
          <li key={d.name} className="flex h-7 items-center gap-2 text-[13px]">
            <button type="button" onClick={own(onPreview)} aria-label={`预览 ${d.name}`} title="预览" className="grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
              <Eye size={15} />
            </button>
            <FileText size={15} className="shrink-0 text-fg-3" />
            <span className="min-w-0 flex-1 truncate text-fg" title={d.name}>
              {d.name}
            </span>
            <span className="num shrink-0 text-[12px] text-fg-3">{fmtSize(d.size)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
