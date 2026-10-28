import { useEffect, useRef, useState } from "react"
import {
  Btn,
  Eraser,
  Modal,
  ModalBody,
  ModalFoot,
  Sparkles,
  TitleHead,
} from "@/aurora-kit"
import { CLIPS } from "../hd/store"

/** 模拟原片中的硬字幕（秒） */
const CAPTIONS: [number, number, string][] = [
  [0, 2.5, "这片森林已经沉睡了一百年"],
  [2.5, 5, "直到那一天，她独自踏上旅程"],
  [5, 7.5, "没有人知道前方等待她的是什么"],
  [7.5, 10.5, "但她知道，自己必须找到答案"],
]

const MODES = [
  {
    icon: Eraser,
    name: "普通去除",
    desc: "字幕背景简单（纯色、虚化背景）时使用",
  },
  {
    icon: Sparkles,
    name: "深度去除",
    desc: "字幕背景较为复杂（人物、纹理、运动画面）时使用",
  },
]

/**
 * 查看示例：两列对比原视频与无字幕视频。
 * 两路视频以无字幕路为主时钟，偏差超过 0.08 秒时校正原视频路，字幕随主时钟切换。
 */
export function ExampleModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [t, setT] = useState(0)
  const clean = useRef<HTMLVideoElement>(null)
  const raw = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!open) return
    const a = clean.current
    if (!a) return
    const sync = () => {
      const b = raw.current
      if (b && Math.abs(b.currentTime - a.currentTime) > 0.08)
        b.currentTime = a.currentTime
      setT(a.currentTime)
    }
    a.addEventListener("timeupdate", sync)
    return () => a.removeEventListener("timeupdate", sync)
  }, [open])

  const line = CAPTIONS.find(([s, e]) => t >= s && t < e)?.[2] ?? CAPTIONS[0][2]

  return (
    <Modal open={open} onClose={onClose} size="lg" label="消除字幕效果示例">
      <TitleHead title="效果示例" />
      <ModalBody>
        <p className="mb-4 text-[13px] text-fg-2">
          AI
          自动识别并擦除画面中的硬字幕，智能补全被遮挡的背景，画面无模糊、无残影。
        </p>
        <ul aria-label="去除模式" className="mb-4 grid grid-cols-2 gap-3">
          {MODES.map(({ icon: Icon, name, desc }) => (
            <li
              key={name}
              className="flex items-start gap-3 rounded-md bg-surface-2 p-3"
            >
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-sm bg-surface-3 text-fg-2">
                <Icon size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-fg">
                  {name}
                </span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-fg-3">
                  {desc}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-3">
          <figure className="min-w-0">
            <div className="relative aspect-video overflow-hidden rounded-md bg-bg">
              <video
                ref={raw}
                src={CLIPS.sintel}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 size-full object-cover"
              />
              <span className="absolute inset-x-6 bottom-[9%] text-center text-[15px] leading-snug font-semibold text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.9),0_0_6px_rgb(0_0_0/0.6)]">
                {line}
              </span>
              <span className="absolute top-3 left-3 rounded-xs bg-black/55 px-2 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
                原视频
              </span>
            </div>
            <figcaption className="mt-2 text-center text-[12px] text-fg-3">
              含硬字幕的原片
            </figcaption>
          </figure>
          <figure className="min-w-0">
            <div className="relative aspect-video overflow-hidden rounded-md bg-bg">
              <video
                ref={clean}
                src={CLIPS.sintel}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 size-full object-cover"
              />
              <span className="absolute top-3 left-3 rounded-xs bg-accent px-2 py-1 text-[11px] font-semibold text-white">
                无字幕视频
              </span>
            </div>
            <figcaption className="mt-2 text-center text-[12px] text-fg-3">
              字幕清除后的成片
            </figcaption>
          </figure>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={onClose}>
          关闭
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
