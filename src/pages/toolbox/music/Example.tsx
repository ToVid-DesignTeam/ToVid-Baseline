import { Btn, Modal, ModalBody, ModalFoot, Music, Sparkles, TitleHead } from '@/aurora-kit'
import { CLIPS } from '../hd/store'
import { FIXED_COST, MODEL } from './store'

/** 示例提示词与对应的配乐风格 */
const SAMPLES: { scene: string; prompt: string; result: string[] }[] = [
  { scene: '门店探店', prompt: '轻快都市感，吉他为主，避免低频鼓点过重', result: ['都市流行', '木吉他', '中速 110 BPM'] },
  { scene: '护肤种草口播', prompt: '温暖治愈的钢琴与弦乐，不要盖过人声', result: ['治愈氛围', '钢琴 · 弦乐', '慢速 80 BPM'] },
  { scene: '不填写提示词', prompt: '模型根据画面节奏、场景与情绪自动匹配', result: ['自动匹配', '随画面起伏', '时长与原片一致'] },
]

/** 查看示例：说明配乐方式 + 示例视频 + 提示词与配乐结果对照 */
export function ExampleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="lg" label="智能配乐效果示例">
      <TitleHead title="效果示例" />
      <ModalBody>
        <p className="mb-4 text-[13px] text-fg-2">
          {MODEL} 分析视频画面的节奏、场景与情绪，生成与原片等长的背景音乐并合成到视频中；可为每个视频单独填写提示词，指定风格、乐器与节奏。固定 {FIXED_COST} 影豆 / 个，与时长无关。
        </p>
        <div className="relative aspect-video overflow-hidden rounded-md bg-bg">
          <video src={CLIPS.friday} autoPlay muted loop playsInline controls className="size-full object-cover" />
          <span className="absolute top-3 right-3 flex items-center gap-1 rounded-xs bg-accent px-2 py-1 text-[11px] font-semibold text-white">
            <Music size={12} />
            已匹配 BGM
          </span>
        </div>
        <ul aria-label="提示词示例" className="mt-4 grid grid-cols-3 gap-3">
          {SAMPLES.map((s) => (
            <li key={s.scene} className="flex flex-col gap-2 rounded-md bg-surface-2 p-3">
              <span className="text-[12px] font-semibold text-fg">{s.scene}</span>
              <p className="text-[12px] leading-relaxed text-fg-2">{s.prompt}</p>
              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                <Sparkles size={12} className="text-accent" />
                {s.result.map((r) => (
                  <span key={r} className="rounded-xs bg-surface-3 px-1.5 py-0.5 text-[11px] text-fg-2">
                    {r}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={onClose}>
          关闭
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
