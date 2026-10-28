import { useState } from 'react'
import { Btn, Drawer, ModalBody, ModalFoot, SlidersHorizontal, TitleHead, toast } from '@/aurora-kit'
import { MODELS, ModelCard, ResolutionTabs, type Model, type Resolution } from './Picker'

/** 输出设置：第一步（选择爆款）选定后带入第二步，可在第二步的输出设置抽屉中修改 */
export type Output = { model: Model['id']; res: Resolution }
export const modelOf = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[0]

/**
 * 输出设置按钮（描边纯图标，放在第二步底部操作栏「下一步」右侧）+ 右侧抽屉：选择模型 / 输出分辨率。
 * 打开时以当前设置（默认带出第一步的选择）为草稿，点击「确定」后生效；元素工坊与逆向工坊共用。
 */
export function OutputSettings({ value, onChange }: { value: Output; onChange: (v: Output) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const cur = modelOf(draft.model)
  const show = () => (setDraft(value), setOpen(true))
  // 模型与分辨率联动：新模型不支持当前分辨率时切换为该模型的默认分辨率
  const pickModel = (m: Model) => {
    const ok = (m.res as readonly Resolution[]).includes(draft.res)
    setDraft({ model: m.id, res: ok ? draft.res : m.def })
    if (!ok) toast.info(`${m.name} 不支持 ${draft.res}，已切换为 ${m.def}`)
  }
  const apply = () => {
    setOpen(false)
    if (draft.model === value.model && draft.res === value.res) return
    onChange(draft)
    toast.success(`输出设置已更新：${cur.name} · ${draft.res}`)
  }
  return (
    <>
      <Btn v="outline" onClick={show} aria-label="输出设置" title="输出设置" aria-haspopup="dialog" className="w-10 px-0">
        <SlidersHorizontal size={16} />
      </Btn>
      <Drawer open={open} onClose={() => setOpen(false)} side="right" label="输出设置">
        <TitleHead title="输出设置" />
        <ModalBody>
          {/* 选择方式同第一步拆解后右侧「输出设置」：下拉选择模型 + 分辨率选项卡 */}
          <div className="mb-4">
            <div className="mb-2 text-[12px] text-fg-3">选择模型</div>
            <ModelCard value={cur.id} onChange={pickModel} />
          </div>
          <div>
            <div className="mb-2 text-[12px] text-fg-3">输出分辨率</div>
            <ResolutionTabs value={draft.res} onChange={(res) => setDraft((d) => ({ ...d, res }))} allowed={cur.res} />
          </div>
        </ModalBody>
        <ModalFoot note="默认带出第一步的选择">
          <Btn v="ghost" onClick={() => setOpen(false)}>
            取消
          </Btn>
          <Btn onClick={apply}>确定</Btn>
        </ModalFoot>
      </Drawer>
    </>
  )
}
