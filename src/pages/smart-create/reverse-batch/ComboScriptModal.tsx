import { useEffect, useState } from 'react'
import {
  Btn,
  Camera,
  ELEMENT_TONE,
  FIELD_GAP,
  Field,
  Grid3x3,
  IconBtn,
  Image as ImageIcon,
  MessageSquare,
  Minus,
  Modal,
  ModalBody,
  ModalFoot,
  Plus,
  RotateCcw,
  ScrollText,
  Tag,
  TitleHead,
  X,
  toast,
} from '@/aurora-kit'
import { fmtSec } from '../element/analyze'
import { SectionTitle } from '../element/ActEditor'
import { td as baseTd, th } from '../element/WorkshopModals'
import {
  RB_EL_META,
  comboTitleOf,
  type RBCombo,
  type RBElement,
  type RBShotScript,
} from './data'

/**
 * 查看 / 编辑脚本弹窗（对应图 5，修正原型多脚本错误）：
 * - 严格只有一段脚本（即 Step 1 截取的那唯一一段视频的分镜脚本，绝不出现多段脚本）
 * - 支持直接修改每个分镜的镜头描述、画面描述、口播台词与分镜时长
 * - 保存后更新全局脚本版本，后续无论是单条生成还是批量生成，均严格按照新脚本逻辑执行
 */
export function ComboScriptModal({
  open,
  combo,
  comboNo,
  script,
  initialScript,
  onClose,
  onSave,
}: {
  open: boolean
  combo: RBCombo | null
  comboNo: number
  script: RBShotScript[]
  initialScript: RBShotScript[]
  onClose: () => void
  onSave: (next: RBShotScript[]) => void
}) {
  const [draft, setDraft] = useState<RBShotScript[]>(script)

  useEffect(() => {
    if (open) {
      setDraft(script.map((s) => ({ ...s, line: { ...s.line } })))
    }
  }, [open, script])

  const patchShot = (idx: number, patch: Partial<Omit<RBShotScript, 'line'>> & { lineText?: string }) => {
    setDraft((prev) =>
      prev.map((s, i) =>
        i !== idx
          ? s
          : {
              ...s,
              ...(patch.title !== undefined && { title: patch.title }),
              ...(patch.camera !== undefined && { camera: patch.camera }),
              ...(patch.desc !== undefined && { desc: patch.desc }),
              ...(patch.lineText !== undefined && { line: { ...s.line, text: patch.lineText } }),
            },
      ),
    )
  }

  /** 调整单个分镜时长（秒，至少 1 秒），自动顺延后续分镜起止时间以保持时间轴连续 */
  const changeShotDuration = (idx: number, nextDur: number) => {
    const dur = Math.max(1, Math.min(15, Math.round(nextDur)))
    setDraft((prev) => {
      let cursor = prev[0]?.start ?? 0
      return prev.map((s, i) => {
        const d = i === idx ? dur : Math.max(1, s.end - s.start)
        const start = cursor
        const end = cursor + d
        cursor = end
        return { ...s, start, end }
      })
    })
  }

  const totalSec = draft.reduce((sum, s) => sum + Math.max(1, s.end - s.start), 0)
  const headerNo = comboNo > 0 ? `脚本 · #${String(comboNo).padStart(2, '0')}` : '编辑片段脚本'
  const subLabel = combo ? comboTitleOf(combo) : '应用于全部组合的基础分镜脚本'

  return (
    <Modal open={open} onClose={onClose} size="lg" label={headerNo}>
      <TitleHead title={headerNo} right={<IconBtn n="x" label="关闭" onClick={onClose} />} />

      <div className="flex flex-wrap items-center justify-between gap-2 px-6 pt-1 pb-3 text-[12px] text-fg-3">
        <span className="truncate">{subLabel}</span>
        <Tag tone="accent">共 {draft.length} 个分镜 · 总时长 {totalSec}s</Tag>
      </div>

      <ModalBody className="pt-1">
        {/* 唯一一段脚本容器（无多段脚本） */}
        <section className="rounded-lg bg-surface-2/55 p-4">
          <header className="mb-3.5">
            <SectionTitle icon={ScrollText} title="片段脚本">
              <span className="ml-1 text-[12px] text-fg-3">点击下方各字段可直接编辑修改，保存后生成将按新脚本执行</span>
            </SectionTitle>
          </header>

          <ol className="space-y-3">
            {draft.map((s, idx) => {
              const dur = Math.max(1, s.end - s.start)
              return (
                <li key={s.no} className="rounded-md bg-surface p-4 shadow-[var(--shadow-1)]">
                  {/* 分镜头部：镜号 + 分镜动作名 + 时间段与时长微调 */}
                  <div className="mb-3 flex flex-wrap items-center gap-2.5">
                    <span className="num grid h-6 shrink-0 place-items-center rounded-xs bg-surface-2 px-2 text-[12px] font-bold text-accent">
                      #{String(s.no).padStart(2, '0')}
                    </span>
                    <input
                      aria-label={`分镜 ${s.no} 标题`}
                      value={s.title}
                      onChange={(e) => patchShot(idx, { title: e.target.value })}
                      className="min-w-0 flex-1 rounded-xs bg-transparent px-1.5 py-0.5 text-[14px] font-semibold text-fg outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2 focus:ring-1 focus:ring-accent"
                    />

                    <div className="flex shrink-0 items-center gap-1.5 rounded-sm bg-surface-2 px-2.5 py-1 text-[12px]">
                      <span className="num text-fg-3">
                        {fmtSec(s.start)} - {fmtSec(s.end)}
                      </span>
                      <span className="mx-1 h-3 w-px bg-line-2" />
                      <button
                        type="button"
                        aria-label="减少 1 秒"
                        disabled={dur <= 1}
                        onClick={() => changeShotDuration(idx, dur - 1)}
                        className="grid size-5 place-items-center rounded-xs text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-35"
                      >
                        <Minus size={16} className="scale-75" />
                      </button>
                      <span className="num min-w-6 text-center font-semibold text-fg">{dur}s</span>
                      <button
                        type="button"
                        aria-label="增加 1 秒"
                        disabled={dur >= 15}
                        onClick={() => changeShotDuration(idx, dur + 1)}
                        className="grid size-5 place-items-center rounded-xs text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-35"
                      >
                        <Plus size={16} className="scale-75" />
                      </button>
                    </div>
                  </div>

                  {/* 三行结构化脚本编辑区（样式对齐逆向工坊 ActScript） */}
                  <div className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 text-[13px]">
                    <span className="flex h-8 items-center gap-1.5 text-[12px] text-fg-3">
                      <Camera size={16} className="scale-90 text-fg-3" />
                      分镜镜头
                    </span>
                    <input
                      aria-label={`分镜 ${s.no} 镜头描述`}
                      value={s.camera}
                      onChange={(e) => patchShot(idx, { camera: e.target.value })}
                      placeholder="描述景别与运镜方式"
                      className="h-8 w-full rounded-sm bg-surface-2/60 px-2.5 text-[13px] text-fg outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2 focus:ring-1 focus:ring-accent"
                    />

                    <span className="flex h-8 items-center gap-1.5 text-[12px] text-fg-3">
                      <ImageIcon size={16} className="scale-90 text-fg-3" />
                      画面描述
                    </span>
                    <textarea
                      rows={2}
                      aria-label={`分镜 ${s.no} 画面描述`}
                      value={s.desc}
                      onChange={(e) => patchShot(idx, { desc: e.target.value })}
                      placeholder="描述画面主体动作、场景光影与产品互动"
                      className="w-full resize-none rounded-sm bg-surface-2/60 px-2.5 py-1.5 text-[13px] leading-relaxed text-fg outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2 focus:ring-1 focus:ring-accent"
                    />

                    <span className="flex h-8 items-center">
                      <span
                        className={`inline-flex h-5 items-center gap-1 rounded-xs px-1.5 text-[12px] leading-none font-medium ${ELEMENT_TONE.copy.tint}`}
                      >
                        <MessageSquare size={16} className="scale-75" />
                        {s.line.label}
                      </span>
                    </span>
                    <input
                      aria-label={`分镜 ${s.no} ${s.line.label}`}
                      value={s.line.text}
                      onChange={(e) => patchShot(idx, { lineText: e.target.value })}
                      placeholder="输入该分镜对应的口播台词"
                      className="h-8 w-full rounded-sm bg-surface-2/60 px-2.5 text-[13px] text-fg outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2 focus:ring-1 focus:ring-accent"
                    />
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      </ModalBody>

      <ModalFoot
        note="编辑保存后，单条与批量生成均按最新脚本逻辑生成视频"
      >
        <Btn
          v="ghost"
          onClick={() => {
            setDraft(initialScript.map((s) => ({ ...s, line: { ...s.line } })))
            toast.info('已恢复为拆解初始脚本，点击保存生效')
          }}
        >
          <RotateCcw size={16} />
          恢复默认
        </Btn>
        <Btn
          v="primary"
          onClick={() => {
            onSave(draft)
            onClose()
          }}
        >
          保存
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/** 重命名全局元素弹窗（重命名后自动同步替换脚本中的元素名） */
export function RenameElementModal({
  el,
  taken,
  onClose,
  onSave,
}: {
  el: RBElement | null
  taken: (name: string) => boolean
  onClose: () => void
  onSave: (nextName: string) => void
}) {
  const [name, setName] = useState('')
  useEffect(() => {
    if (el) setName(el.name)
  }, [el])

  const trimmed = name.trim()
  const dup = !!trimmed && taken(trimmed)

  return (
    <Modal open={!!el} onClose={onClose} size="sm" label="重命名全局元素">
      <TitleHead title="重命名全局元素" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <Field
          label="元素名称"
          required
          value={name}
          onChange={setName}
          max={20}
          error={dup ? '已存在同名全局元素' : undefined}
          placeholder="请输入元素名称"
        />
        <p className="text-[12px] text-fg-3">重命名后，分镜脚本中对应的元素名称也将自动同步替换。</p>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          v="primary"
          disabled={!trimmed || dup}
          onClick={() => {
            onSave(trimmed)
            onClose()
          }}
        >
          保存
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/** 单片段分镜拆解表弹窗（参考逆向工坊 ScriptTableModal） */
export function SingleShotTableModal({
  open,
  onClose,
  script,
  elements,
}: {
  open: boolean
  onClose: () => void
  script: RBShotScript[]
  elements: RBElement[]
}) {
  const cell = `${baseTd} border-l border-line`
  return (
    <Modal open={open} onClose={onClose} variant="media" label="分镜拆解表">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h3 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.015em] text-fg">
          <Grid3x3 size={20} className="text-accent" />
          截取片段分镜拆解表
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X size={16} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[860px] border-separate border-spacing-0">
          <thead>
            <tr>
              {['镜号', '时间轴', '分镜镜头', '画面描述', '口播台词', '已绑定素材数'].map((h, i) => (
                <th key={h} className={`${th} ${i ? 'border-l border-line' : ''}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {script.map((s, idx) => (
              <tr key={s.no}>
                <td className={`${baseTd} num font-semibold whitespace-nowrap text-accent`}>
                  S{String(s.no).padStart(2, '0')}
                </td>
                <td className={`${cell} num whitespace-nowrap text-fg-2`}>
                  {fmtSec(s.start)} - {fmtSec(s.end)}
                </td>
                <td className={`${cell} w-[180px] text-fg-2`}>{s.camera}</td>
                <td className={`${cell} min-w-[240px] text-fg`}>{s.desc}</td>
                <td className={`${cell} min-w-[200px] font-medium text-fg`}>「{s.line.text}」</td>
                {idx === 0 && (
                  <td rowSpan={Math.max(1, script.length)} className={`${cell} w-[200px] align-middle`}>
                    <ul className="space-y-2">
                      {elements.map((el) => {
                        const meta = RB_EL_META[el.type]
                        return (
                          <li key={el.id} className="flex items-center justify-between gap-2 text-[12px]">
                            <span className="flex min-w-0 items-center gap-1.5">
                              <Tag tone={meta.tone}>{meta.name}</Tag>
                              <span className="truncate text-fg-2">{el.name}</span>
                            </span>
                            <span className="num shrink-0 font-semibold text-fg">{el.mats.length} 个</span>
                          </li>
                        )
                      })}
                    </ul>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}
