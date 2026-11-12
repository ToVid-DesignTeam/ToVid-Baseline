import { useState } from 'react'
import { Btn, Drawer, ModalBody, SlidersHorizontal, TitleHead, toast } from '@/aurora-kit'
import { CostRow, MODELS, ModelCard, ResolutionTabs, costPerSec, type Model, type Resolution } from './Picker'

/** 输出设置：第一步（选择爆款）选定后带入第二步，可在第二步的输出设置抽屉中修改 */
export type Output = { model: Model['id']; res: Resolution }
export const modelOf = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[0]

/**
 * 输出设置按钮（描边纯图标，放在第二步底部操作栏「下一步」右侧）+ 右侧抽屉：选择模型 / 输出分辨率。
 * 默认带出第一步的选择，点击选项即生效（无取消 / 确定）；元素工坊、逆向工坊与批量复刻共用。
 */
export function OutputSettings({ value, onChange }: { value: Output; onChange: (v: Output) => void }) {
  const [open, setOpen] = useState(false)
  const cur = modelOf(value.model)
  // 点击即生效；模型与分辨率联动：新模型不支持当前分辨率时切换为该模型的默认分辨率
  const pickModel = (m: Model) => {
    const ok = (m.res as readonly Resolution[]).includes(value.res)
    onChange({ model: m.id, res: ok ? value.res : m.def })
    if (!ok) toast.info(`${m.name} 不支持 ${value.res}，已切换为 ${m.def}`)
  }
  return (
    <>
      <Btn v="outline" onClick={() => setOpen(true)} aria-label="输出设置" title="输出设置" aria-haspopup="dialog" className="w-10 px-0">
        <SlidersHorizontal size={16} />
      </Btn>
      <Drawer open={open} onClose={() => setOpen(false)} side="right" label="输出设置">
        <TitleHead title="输出设置" />
        <ModalBody>
          {/* 选择方式同第一步拆解后右侧「输出设置」：下拉选择模型 + 分辨率选项卡；修改即时生效 */}
          {/* 小标题同自主创作输出设置：选择模型 / 参数设置（本功能仅有视频分辨率） */}
          <div className="space-y-6">
            <section aria-label="选择模型">
              <h3 className="mb-3 text-[13px] font-semibold text-fg">选择模型</h3>
              <ModelCard value={cur.id} onChange={pickModel} />
              <p className="mt-2 text-[12px] leading-5 text-fg-3">请根据画面场景选择模型；若生成后效果不满意，可切换模型重试。</p>
            </section>
            <section aria-label="参数设置">
              <h3 className="mb-3 text-[13px] font-semibold text-fg">参数设置</h3>
              <div className="mb-2 text-[13px] text-fg-2">视频分辨率</div>
              <ResolutionTabs value={value.res} onChange={(res) => onChange({ ...value, res })} allowed={cur.res} />
            </section>
            {/* 预计消耗提示：模型基础价 × 分辨率系数，随选择实时计算（同自主创作输出设置） */}
            <div className="rounded-md bg-accent/8 [&>div]:px-4 [&>div]:py-3 [&>div]:text-[13px]">
              <CostRow price={costPerSec(value.model, value.res)} />
            </div>
          </div>
        </ModalBody>
      </Drawer>
    </>
  )
}
