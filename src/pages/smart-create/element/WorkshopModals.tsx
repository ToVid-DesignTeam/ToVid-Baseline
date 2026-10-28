import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, ELEMENT_TONE, FIELD_GAP, Field, MediaBlank, Modal, ModalBody, ModalFoot, Tag, TitleHead, UploadIcon, X } from '@/aurora-kit'
import { fmtSec } from './analyze'
import { EL_NAME, fmtRange, type Act, type Element, type GenClip, type Material } from './workshopData'

/** 配置商品信息：AI 批量生成口播文案的依据 */
export function ProductInfoModal({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (name: string, desc: string) => void }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  return (
    <Modal open={open} onClose={onClose} size="md" label="配置商品信息">
      <TitleHead title="配置商品信息" />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <p className="text-[13px] text-fg-3">AI 将结合商品信息与原视频叙事结构，为所有片段重新生成口播文案。</p>
        <Field label="商品名称" required value={name} onChange={setName} max={30} placeholder="如：玫瑰精华保湿面霜" />
        <Field kind="textarea" rows={4} label="商品描述" value={desc} onChange={setDesc} max={200} placeholder="填写核心卖点、适用人群、价格优惠等，文案会更贴合" />
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!name.trim()} onClick={() => onConfirm(name, desc)}>
          确认
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/** 上传图片：拖拽或点击选择一张图片，可修改名称 */
export function UploadImageModal({ open, title = '上传图片', onClose, onConfirm }: { open: boolean; title?: string; onClose: () => void; onConfirm: (m: Material) => void }) {
  const [img, setImg] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (open) (setImg(null), setName(''))
  }, [open])
  const read = (f?: File) => {
    if (!f || !f.type.startsWith('image/')) return
    setImg(URL.createObjectURL(f))
    setName(f.name.replace(/\.[^.]+$/, ''))
  }
  return (
    <Modal open={open} onClose={onClose} size="md" label={title}>
      <TitleHead title={title} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <button
          onClick={() => input.current?.click()}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => (e.preventDefault(), setOver(false), read(e.dataTransfer.files[0]))}
          className={`group grid h-48 w-full place-items-center overflow-hidden rounded-md transition-colors ${over ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-fg-3 hover:bg-surface-3 hover:text-fg'}`}
        >
          {img ? (
            <img src={img} alt="" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="flex flex-col items-center gap-2 text-[13px]">
              <UploadIcon size={24} />
              点击或拖拽图片到这里
              <span className="text-[12px] text-fg-3">支持 JPG / PNG / WebP</span>
            </span>
          )}
        </button>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (read(e.target.files?.[0]), (e.target.value = ''))} />
        <Field label="图片名称" required value={name} onChange={setName} max={40} placeholder="请输入图片名称" />
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!img || !name.trim()} onClick={() => img && onConfirm({ name: name.trim(), thumb: img })}>
          确认
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

export type PreviewTarget = { title: string; src?: string; cover?: string; meta: [string, ReactNode][]; clip?: GenClip }

/** 视频预览：规范「纯媒体预览」（Modal bare）——媒体直接落在遮罩上，点击遮罩或右上角关闭 */
export function ClipPreviewModal({ target, onClose }: { target: PreviewTarget | null; onClose: () => void }) {
  const [last, setLast] = useState(target)
  if (target && target !== last) setLast(target)
  const t = target ?? last
  return (
    <Modal open={!!target} onClose={onClose} variant="bare" label={t?.title ?? '视频预览'}>
      {t &&
        (t.src ? (
          <video key={t.src} src={t.src} poster={t.cover} controls autoPlay playsInline aria-label={t.title} className="pointer-events-auto block rounded-md bg-black object-contain shadow-[var(--shadow-4)]" style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)' }} />
        ) : (
          <div className="pointer-events-auto grid size-80 place-items-center rounded-md bg-surface">
            <MediaBlank size={48} />
          </div>
        ))}
    </Modal>
  )
}

/** 分镜拆解表单元格样式（元素工坊 / 逆向工坊共用） */
export const th = 'sticky top-0 z-10 h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
export const td = 'border-b border-line bg-surface px-4 py-3 align-top text-[13px] leading-relaxed'

/** 分镜拆解表：同一片段的多个分镜合并「片段」「片段视频」「已替换元素」单元格；已替换元素汇总片段内全部元素（去重）及替换结果 */
export function ShotTableModal({ open, onClose, acts, elements }: { open: boolean; onClose: () => void; acts: Act[]; elements: Element[] }) {
  return (
    <Modal open={open} onClose={onClose} variant="media" label="分镜拆解表">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <h3 className="text-[16px] font-bold tracking-[-0.015em]">分镜拆解表</h3>
          <p className="mt-0.5 text-[12px] text-fg-3">
            共 <span className="num">{acts.length}</span> 个片段 · <span className="num">{acts.reduce((n, a) => n + a.shots.length, 0)}</span> 个分镜
          </p>
        </div>
        <button onClick={onClose} aria-label="关闭" className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
          <X size={16} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[1040px] border-separate border-spacing-0">
          <thead>
            <tr>
              {['片段', '片段视频', '镜号', '时间轴', '画面描述', '口播', '已替换元素'].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {acts.map((a) => {
              const els = elements.filter((e) => e.type !== 'voice' && e.acts.includes(a.id))
              const voice = elements.find((e) => e.type === 'voice')
              return (
                <Fragment key={a.id}>
                  {a.shots.map((s, i) => (
                    <tr key={s.no}>
                      {i === 0 && (
                        <>
                          <td rowSpan={a.shots.length} className={`${td} w-[120px] whitespace-nowrap`}>
                            <div className="font-semibold text-fg">片段 {String(a.no).padStart(2, '0')}</div>
                            <div className="text-[12px] text-fg-3">{a.name}</div>
                            <div className="num mt-1 text-[12px] text-fg-3">{fmtRange(a)}</div>
                          </td>
                          <td rowSpan={a.shots.length} className={`${td} w-[136px]`}>
                            <div className="aspect-video w-28 overflow-hidden rounded-sm bg-surface-2">{a.cover ? <img src={a.cover} alt="" className="size-full object-cover" /> : <MediaBlank size={24} />}</div>
                          </td>
                        </>
                      )}
                      <td className={`${td} num whitespace-nowrap`}>#{String(s.no).padStart(2, '0')}</td>
                      <td className={`${td} num whitespace-nowrap text-fg-2`}>
                        {fmtSec(s.start)} - {fmtSec(s.end)}
                      </td>
                      <td className={`${td} min-w-[200px] text-fg-2`}>{s.desc}</td>
                      <td className={`${td} min-w-[180px] text-fg-2`}>「{s.voice}」</td>
                      {i === 0 && (
                        <td rowSpan={a.shots.length} className={`${td} w-[240px]`}>
                          <ul className="space-y-1.5">
                            {voice?.result && (
                              <li className="flex items-center gap-1.5 text-[12px]">
                                <Tag tone={TONE.voice}>{EL_NAME.voice}</Tag>
                                <span className="text-fg-2">已按「{voice.result.name}」重新生成</span>
                              </li>
                            )}
                            {els.map((e) => (
                              <li key={e.id} className="flex min-w-0 items-center gap-1.5 text-[12px]">
                                <Tag tone={TONE[e.type]}>{e.typeName}</Tag>
                                <span className="truncate text-fg-2" title={e.original}>
                                  {e.original}
                                </span>
                                <span className="text-fg-3">→</span>
                                <span className={`truncate ${e.result ? 'font-medium text-fg' : 'text-fg-3'}`}>{e.result?.name ?? '未替换'}</span>
                              </li>
                            ))}
                            {!els.length && !voice?.result && <li className="text-[12px] text-fg-3">—</li>}
                          </ul>
                        </td>
                      )}
                    </tr>
                  ))}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

/** 元素类型标签色调：统一取 ELEMENT_TONE（口播归入文案分类） */
export const TONE = { voice: ELEMENT_TONE.copy.tone, character: ELEMENT_TONE.character.tone, product: ELEMENT_TONE.product.tone, scene: ELEMENT_TONE.scene.tone } as const
