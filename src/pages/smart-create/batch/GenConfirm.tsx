import { Btn, CreditBtn, Cpu, Modal, ModalBody, ModalFoot, Tag, TipHead } from '@/aurora-kit'
import { CONCURRENCY } from './data'
import { VIDEO_MODELS, videoModelLabel } from '@/app/videoModels'

/** 确认弹窗的单项数据：label + 数值片段（[数字, 单位]） */
export type GenStat = { label: string; prefix?: string; parts: readonly (readonly [number, string])[] }

/**
 * 批量生成确认弹窗（批量复刻 · 生成配置 / 切片裂变 · 脚本预览共用）：
 * 第一行模型 + 清晰度，第二行四项数据（纵向分割线分隔），底部取消 / 确认生成（影豆扣除按钮）。
 */
export function GenConfirmModal({ open, onClose, title, model, res, stats, cost, onConfirm }: { open: boolean; onClose: () => void; title: string; model: { name: string; desc: string }; res: string; stats: GenStat[]; cost: number; onConfirm: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="md" label="确认批量生成">
      <TipHead tone="info" title={title} />
      <ModalBody className="space-y-2">
        {/* 第一行：模型 + 清晰度 */}
        <div className="flex items-center gap-3 rounded-md bg-surface px-4 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
            <Cpu size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-fg">{videoModelLabel(model.name)}</div>
            <div className="mt-0.5 truncate text-[12px] text-fg-3">{model.desc}</div>
          </div>
          <span className="num shrink-0">
            <Tag tone="accent">{res}</Tag>
          </span>
        </div>
        {/* 第二行：四项数据，纵向分割线分隔 */}
        <dl className="flex divide-x divide-line rounded-md bg-surface py-3">
          {stats.map((s) => (
            <SubmitStat key={s.label} {...s} />
          ))}
        </dl>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <CreditBtn
          label="确认生成"
          cost={cost}
          onClick={() => {
            onClose()
            onConfirm()
          }}
        />
      </ModalFoot>
    </Modal>
  )
}

/** 预计耗时估算：单条耗时 ≈ 视频时长 × 6（按模型速度、分辨率折算，至少 1 分钟），CONCURRENCY 条并行生成 */
const MODEL_SPEED: Record<string, number> = Object.fromEntries(VIDEO_MODELS.map((m) => [m.id, m.speed]))
const RES_SPEED: Record<string, number> = { '480P': 0.7, '720P': 1, '1080P': 1.6 }
export function etaOf(n: number, dur: number, o: { model: string; res: string }) {
  const each = Math.max(60, dur * 6 * (MODEL_SPEED[o.model] ?? 1) * (RES_SPEED[o.res] ?? 1))
  const min = Math.max(1, Math.ceil((Math.ceil(n / CONCURRENCY) * each) / 60))
  const h = Math.floor(min / 60)
  const m = min % 60
  return [...(h ? [[h, '小时'] as const] : []), ...(m || !h ? [[m, '分钟'] as const] : [])]
}

/** 确认弹窗内的单项数据（四列并排，由外层纵向分割线分隔）：数字大字号 + 单位小字号；默认等分，内容较长的一列按内容撑宽（min-w-max），保证完整展示不省略 */
function SubmitStat({ label, prefix, parts }: GenStat) {
  return (
    <div className="min-w-max flex-1 basis-0 px-4">
      <dt className="text-[12px] whitespace-nowrap text-fg-3">{label}</dt>
      <dd className="mt-1 flex items-baseline gap-x-1 whitespace-nowrap">
        {prefix && <span className="text-[12px] text-fg-3">{prefix}</span>}
        {parts.map(([n, u]) => (
          <span key={u} className="inline-flex items-baseline gap-0.5 whitespace-nowrap">
            <span className="num text-[20px] leading-tight font-semibold text-fg">{n}</span>
            <span className="text-[12px] text-fg-3">{u}</span>
          </span>
        ))}
      </dd>
    </div>
  )
}
