import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { AssetGlyph, AudioWaveform, Btn, FIELD_GAP, Field, Modal, ModalBody, ModalFoot, Play, TitleHead, WxNewFolder, toast } from '@/aurora-kit'
import { MaterialTree, useTreeOpen } from '@/components/MaterialPicker'
import { InlineName } from '@/pages/canvas/Cards'
import { addAssets, ancestors, createFolder, rename, useAssets, type Asset } from '@/pages/assets/store'

/** 待保存的素材：图片传 src；视频传 file（播放地址）+ src（封面）；音色传 file + lang / style */
export type SaveItem = Pick<Asset, 'src' | 'file' | 'w' | 'h' | 'duration' | 'format' | 'lang' | 'style' | 'wave'> & { kind: 'image' | 'video' | 'voice' | 'audio'; name: string; desc?: string; meta?: [string, ReactNode][] }

/**
 * 保存至素材库（全站共用）：名称 / 描述 / 保存位置（素材库目录树，同资产库目录样式）；
 * 可在当前选中的目录下新建文件夹（行内命名，Enter 确认 / Esc 取消命名）。meta 为只读信息（如分辨率、时长、模型）。
 */
/** onConfirm：自定义确认（如剪辑合成「合成成片」：先命名与选目录，合成完成后再入库）；不传时直接保存至素材库 */
export type SaveTarget = { name: string; desc: string; parent: string | null; path: string }
export function SaveToLibraryModal({ item, onClose, title = '保存至素材库', ok = '保存', onConfirm, children }: { item: SaveItem | null; onClose: () => void; title?: string; ok?: ReactNode; onConfirm?: (t: SaveTarget) => void; /** 底部附加内容（如消耗提示） */ children?: ReactNode }) {
  const { items } = useAssets()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [to, setTo] = useState<string | null>(null)
  const [naming, setNaming] = useState<string | null>(null)
  const tree = useTreeOpen()
  const [last, setLast] = useState(item)
  // 只在打开 / 切换到另一个素材时重置表单（调用方每次渲染可能传入新对象）
  const key = item ? `${item.kind}:${item.file ?? item.src}:${item.name}` : null
  useEffect(() => {
    if (!item) return
    setLast(item)
    setName(item.name)
    setDesc(item.desc ?? '')
    setNaming(null)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  // 所有 Hook 必须在提前 return 之前调用，否则弹窗从关闭切到打开时 Hook 数量变化会导致整页崩溃
  const [infoRef, side] = useHeight(88)
  const cur = item ?? last
  if (!cur) return null
  const noun = { video: '视频', image: '图片', voice: '音色', audio: '音频' }[cur.kind]

  const path = ['素材库', ...ancestors(items, to).map((a) => a.name)].join(' / ')
  const newFolder = () => {
    const id = createFolder('material', to)
    if (to) tree.toggle(to, true)
    tree.toggle('material', true)
    setTo(id)
    setNaming(id)
  }
  const save = () => {
    if (onConfirm) return onConfirm({ name: name.trim(), desc: desc.trim(), parent: to, path }), onClose()
    const { meta: _meta, ...a } = cur
    addAssets([{ ...a, root: 'material', parent: to, name: name.trim(), desc: desc.trim() }])
    toast.success(`已保存至「${path}」`)
    onClose()
  }

  return (
    <Modal open={!!item} onClose={onClose} size="lg" label={title}>
      <TitleHead title={title} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <div className="flex items-start gap-4">
          {/* 缩略图边长 = 右侧「名称 + 属性标签」总高度，二者上下对齐 */}
          <div className="relative shrink-0 overflow-hidden rounded-md bg-surface-2" style={{ width: side, height: side }}>
            {cur.kind === 'voice' || cur.kind === 'audio' ? (
              <span className="grid size-full place-items-center">
                <AssetGlyph tone={cur.kind === 'audio' ? 'success' : 'violet'} shape="circle">
                  <AudioWaveform size={24} />
                </AssetGlyph>
              </span>
            ) : cur.src ? <img src={cur.src} alt="" className="size-full object-cover" /> : cur.file && <video src={`${cur.file}#t=0.1`} muted preload="metadata" className="size-full object-cover" />}
            {cur.kind === 'video' && (
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid size-7 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm">
                  <Play size={16} className="translate-x-px" />
                </span>
              </span>
            )}
          </div>
          <div ref={infoRef} className="flex min-w-0 flex-1 flex-col" style={{ gap: FIELD_GAP }}>
            <Field label={`${noun}名称`} required value={name} onChange={setName} max={40} placeholder={`请输入${noun}名称`} />
            {cur.meta && cur.meta.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {cur.meta.map(([k, v]) => (
                  <span key={k} className="num inline-flex h-6 items-center gap-1 rounded-xs bg-surface-2 px-2 text-[12px] text-fg-2">
                    <span className="text-fg-3">{k}</span>
                    {v}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <Field kind="textarea" rows={3} label={`${noun}描述`} value={desc} onChange={setDesc} max={200} placeholder={`请输入${noun}描述，便于检索与复用`} />
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] text-fg-2">
              保存位置 <span className="text-danger">*</span>
            </span>
            <Btn v="ghost" s="sm" onClick={newFolder} disabled={!!naming}>
              <WxNewFolder size={16} />
              新建文件夹
            </Btn>
          </div>
          <div className="h-[220px] overflow-y-auto rounded-md bg-surface-2 p-1.5">
            <MaterialTree
              items={items}
              folder={to}
              open={tree.open}
              q=""
              onGo={(id) => !naming && setTo(id)}
              onToggle={tree.toggle}
              nameOf={(f) => (f.id === naming ? <InlineName value={f.name} onDone={(v) => (v && v !== f.name && rename(f.id, v), setNaming(null))} className="w-full rounded-xs bg-surface px-1.5 py-0.5 text-[13px] outline-none ring-1 ring-accent" /> : undefined)}
            />
          </div>
          <p className="mt-2 truncate text-[12px] text-fg-3">
            将保存至：<span className="text-fg-2">{path}</span>
          </p>
        </div>
      </ModalBody>
      <ModalFoot note={children}>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!name.trim() || !!naming} onClick={save}>
          {ok}
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/** 观测元素高度（随内容换行变化），用于让缩略图与右侧信息区等高；返回 callback ref 以适配弹窗延迟挂载 */
function useHeight(fallback: number) {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [h, setH] = useState(fallback)
  useLayoutEffect(() => {
    if (!el) return
    const on = () => setH(Math.round(el.getBoundingClientRect().height) || fallback)
    on()
    const ro = new ResizeObserver(on)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el, fallback])
  return [setEl, h] as const
}
