import { createContext, useContext, useId, useState, type ReactNode } from 'react'
import { Btn, CheckIcon, ChevronDown, Tag, X } from '@/aurora-kit'
import type { Edition, Plan } from './data'

const Expanded = createContext(false)

/** 同一页签下的卡片一起展开，便于逐行对比。 */
export function PerkDisclosure({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const gridId = useId()

  return (
    <>
      <div id={gridId}>
        <Expanded.Provider value={expanded}>{children}</Expanded.Provider>
      </div>
      <div className="mt-6 flex justify-center">
        <Btn
          v="secondary"
          aria-controls={gridId}
          aria-expanded={expanded}
          className="scroll-mb-6 gap-1.5 rounded-full! px-5! text-sm! font-medium!"
          onClick={event => {
            const trigger = event.currentTarget
            setExpanded(!expanded)
            // 收起长列表后，保留触发按钮在视野中。
            if (expanded) requestAnimationFrame(() => trigger.scrollIntoView({ block: 'end' }))
          }}
        >
          {expanded ? '收起权益' : '更多权益'}
          <ChevronDown size={16} className={`motion-safe:transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </Btn>
      </div>
    </>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 border-t border-line pt-5">
      <div role="heading" aria-level={4} className="text-sm font-bold text-fg">{title}</div>
      <ul className="mt-3 space-y-2.5">{children}</ul>
    </div>
  )
}

type RowProps = {
  label: string
  included?: boolean
  value?: string
  note?: string
  showEmptyValue?: boolean
  pending?: boolean
  festival?: boolean
}

function Row({ label, included = true, value, note, showEmptyValue, pending, festival }: RowProps) {
  const unlocked = festival && (!included || pending)
  const available = included || unlocked
  return (
    <li className={`flex items-start gap-2 text-sm leading-5 ${available ? 'text-fg' : 'text-fg-3'}`}>
      {available
        ? <CheckIcon size={16} variant="line" className="mt-0.5 shrink-0 text-[color:var(--offer,var(--fg))]" />
        : <X size={16} className="mt-0.5 shrink-0" />}
      <span className="sr-only">{pending && !unlocked ? '待开发：' : available ? '包含：' : '不包含：'}</span>
      <span className={unlocked ? 'min-w-0' : 'shrink-0'}>{label}</span>
      {unlocked ? (
        <span className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-x-2">
          {value && <span className="num font-semibold text-[color:var(--offer,var(--fg))]">{value}</span>}
          <Tag tone="accent">双旦限免</Tag>
        </span>
      ) : pending ? (
        <span className="ml-auto flex"><Tag tone="warning">待开发</Tag></span>
      ) : !included ? (
        showEmptyValue && <span aria-hidden className="ml-auto">—</span>
      ) : value && (
        <span className="ml-auto flex flex-wrap items-baseline justify-end gap-x-2 text-right">
          <span className="num font-semibold text-[color:var(--offer,var(--fg))]">{value}</span>
          {note && <span className="text-xs text-fg-2">{note}</span>}
        </span>
      )}
    </li>
  )
}

export default function PerkList({ product, festival = false, compassOnly = false }: { product: Plan | Edition; festival?: boolean; compassOnly?: boolean }) {
  const expanded = useContext(Expanded)
  const tier = 'tier' in product ? product.tier : undefined
  const trial = tier === '免费体验'
  const seats = product.seats
  const enterprise = !!seats
  // 体验期开放全部工具，不能按套餐价格推断权限。
  const batch = trial || enterprise
  const advanced = batch || tier === '创作者'
  const expandable = trial ? undefined : '可增购'
  const knowledgeGift = festival && (tier === '个人' || tier === '创作者')

  return (
    <div aria-label="版本权益" role="group" className="min-w-0 px-1">
      <Group title="灵感与作品资产">
        <Row label="灵感中心" />
        <Row label="精选作品" />
        <Row label="我的作品" />
        <Row label="资产库" />
        <Row label="存储空间" value={product.storage} note={expandable} />
        <Row label="知识库空间" included={!!product.knowledge} value={knowledgeGift ? '60 MB' : product.knowledge} note={expandable} showEmptyValue festival={knowledgeGift} />
        <Row label="可去除水印" included={!trial} festival={festival} />
      </Group>
      {expanded && (
        <>
          <Group title="创作与制作工具">
            <Row label="编导产线" included={advanced} festival={festival} />
            <Row label="万象制作 · 自主创作" />
            <Row label="万象制作 · 元素工坊" />
            <Row label="万象制作 · 逆向工坊" />
            <Row label="万象制作 · 批量复刻" included={batch} festival={festival} />
            <Row label="万象制作 · 批量克隆" included={batch} festival={festival} />
            <Row label="万象制作 · 切片裂变" included={batch} festival={festival} />
            <Row label="万象画布" included={advanced} festival={festival} />
            <Row label="一键梦工厂" included={batch} festival={festival} />
            <Row label="百宝箱 · 爆款拆解" />
            <Row label="百宝箱 · 一键高清" included={advanced} festival={festival} />
            <Row label="百宝箱 · 消除字幕" included={advanced} festival={festival} />
            <Row label="百宝箱 · AI 生图" />
            <Row label="百宝箱 · 动作复刻" included={advanced} festival={festival} />
            <Row label="百宝箱 · 智能配乐" included={advanced} festival={festival} />
            <Row label="百宝箱 · 剪辑合成" />
            <Row label="爆款公式" included={advanced} festival={festival} />
            {festival && (
              <>
                <Row label="全部模型与模板" />
                <Row label="文案生成" value="免费不限量" />
              </>
            )}
          </Group>
          <Group title="提效与经营数据">
            <Row label="投放罗盘" included={enterprise} festival={festival} />
            {!compassOnly && (
              <>
                <Row label="驾驶舱" included={enterprise || tier === '创作者'} pending={tier === '创作者'} festival={festival} />
                <Row label="团队管理" included={enterprise} festival={festival} />
                <Row
                  label="增加席位"
                  included={enterprise}
                  festival={festival}
                  value={seats && `含 ${seats.base} 席，最多 ${seats.max} 席`}
                  note={'emblem' in product ? `加购 ¥${product.seats.price} / 席` : undefined}
                />
              </>
            )}
          </Group>
        </>
      )}
    </div>
  )
}
