import { useEffect, useRef, useState } from 'react'
import { Btn, Pause, Play } from '@/aurora-kit'
import type { BrowserOpts, BrowserScope } from '@/components/MaterialPicker'
import { mediaOf } from './AssetItem'
import VoiceFilterBar, { matchVoice, voiceFiltering, type VoiceFilter } from './VoiceFilterBar'
import { SLICE_FOLDER, isWithin, type Asset } from './store'

/** 选中的音色（素材库音色或本地上传） */
export type Voice = { id: string; name: string; sub?: string; file?: string }
export const voiceOf = (a: Asset): Voice => ({ id: a.id, name: a.name, sub: [a.style, a.lang].filter(Boolean).join(' | '), file: a.file })

/** 选择音色时素材库只显示两个分组：系统预设（「系统预设」目录内的音色）/ 自定义（其余位置的用户音色，含在线录音） */
export const VOICE_SCOPES: BrowserScope[] = [
  { id: 'scope-preset-voice', name: '系统预设音色', test: (a, items) => isWithin(items, a.parent, SLICE_FOLDER) },
  { id: 'scope-custom-voice', name: '自定义音色', test: (a, items) => !isWithin(items, a.parent, SLICE_FOLDER) },
]

/** 音色试听：有文件时播放文件，示例音色用语音合成朗读试听文案 */
function useVoicePreview(active: boolean) {
  const [id, setId] = useState<string | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const stop = () => {
    audio.current?.pause()
    audio.current = null
    window.speechSynthesis?.cancel()
    setId(null)
  }
  useEffect(() => (active ? undefined : stop()), [active]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, []) // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (v: Voice) => {
    const was = id === v.id
    stop()
    if (was) return
    setId(v.id)
    if (v.file) {
      const el = new Audio(v.file)
      el.onended = () => setId(null)
      audio.current = el
      void el.play().catch(() => setId(null))
    } else if (window.speechSynthesis) {
      const u = new SpeechSynthesisUtterance(`你好，我是${v.name}，很高兴为你介绍今天的好物。`)
      u.lang = 'zh-CN'
      u.pitch = /男|沉稳/.test(`${v.name}${v.sub ?? ''}`) ? 0.7 : 1.2
      u.onend = () => setId(null)
      window.speechSynthesis.speak(u)
    } else setTimeout(() => setId(null), 1500)
  }
  return { id, toggle }
}

/**
 * 素材库选择音色的统一内容（新建数字人 · 选择音色抽屉 / 元素工坊 · 生成口播音频 · 选择音色弹窗共用）：
 * 目录只显示「系统预设音色 / 自定义音色」两个分组，分组内有性别 / 语种 / 年龄段筛选栏，音色卡片悬浮可试听。
 * active：所在抽屉 / 弹窗是否打开（关闭时停止试听）。返回值直接展开传给 useLibraryBrowser。
 */
export function useVoiceBrowse(active: boolean): Pick<BrowserOpts, 'scopes' | 'refine' | 'media'> {
  // 音色筛选（同资产库 · 系统预设 / 音色文件）：在两个音色分组间切换时保留
  const [vf, setVf] = useState<VoiceFilter>({})
  const preview = useVoicePreview(active)
  return {
    scopes: VOICE_SCOPES,
    refine: { active: voiceFiltering(vf), test: (a) => matchVoice(vf, a), bar: (total) => <VoiceFilterBar raised value={vf} onChange={setVf} total={total} /> },
    media: (a) => {
      const on = preview.id === a.id
      return (
        <div className="relative flex size-full items-center justify-center">
          {mediaOf(a)}
          <span className={`absolute inset-x-0 bottom-1 flex justify-center transition-opacity duration-200 ${on ? 'opacity-100' : 'opacity-0 group-hover/c:opacity-100'}`}>
            <Btn v="secondary" s="sm" className="!rounded-full" onClick={(e) => (e.stopPropagation(), preview.toggle(voiceOf(a)))}>
              {on ? <Pause size={16} /> : <Play size={16} />}
              {on ? '停止' : '试听'}
            </Btn>
          </span>
        </div>
      )
    },
  }
}
