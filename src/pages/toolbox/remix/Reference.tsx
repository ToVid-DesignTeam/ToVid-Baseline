import { useEffect, useRef, useState } from 'react'
import { Btn, CloudUpload, Modal, ModalBody, ModalFoot, TitleHead, X } from '@/aurora-kit'
import { analyze } from './media'
import { seconds } from './plan'

export default function Reference({ limit, onApply, onClose }: {
  limit: number; onApply: (times: number[]) => void; onClose: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const job = useRef<AbortController | null>(null)
  const [name, setName] = useState('')
  const [progress, setProgress] = useState(0)
  const [times, setTimes] = useState<number[]>([])
  const [error, setError] = useState(false)
  const total = times.reduce((a, b) => a + b, 0)
  useEffect(() => () => job.current?.abort(), [])
  const load = async (file?: File) => {
    if (!file) return
    job.current?.abort()
    const { signal } = (job.current = new AbortController())
    setName(file.name)
    setError(false)
    setTimes([])
    setProgress(0)
    try {
      const result = await analyze(file, signal, setProgress)
      if (!signal.aborted) setTimes(result)
    } catch {
      if (!signal.aborted) setError(true)
    }
  }
  return (
    <Modal open onClose={onClose} label="参考视频分段">
      <TitleHead title="参考视频分段" right={<Btn s="sm" v="ghost" className="w-8" aria-label="关闭" onClick={onClose}><X size={20} /></Btn>} />
      <ModalBody>
        <p className="mb-4 text-sm leading-6 text-fg-2">识别镜头切换，按原视频的节奏设置每段时长。参考视频不会作为素材参与混剪。</p>
        <input ref={input} type="file" hidden accept="video/*" onChange={(e) => { load(e.target.files?.[0]); e.target.value = '' }} />
        <button className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-line-2 bg-surface-2 p-6 text-sm hover:border-accent"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]) }}
          onClick={() => input.current?.click()}>
          <CloudUpload size={32} className="text-accent" />
          <span className="block w-full truncate">{name || '点击上传或拖入一条参考视频'}</span>
          <span className="text-xs text-fg-2">{name ? '点击重新选择' : '支持浏览器可播放的 MP4、MOV、WebM 等格式'}</span>
        </button>
        {error ? <p className="mt-4 text-sm text-danger">无法读取视频，请更换文件或编码格式。</p>
          : times.length > 0 ? (
            <div className="mt-4 text-sm">
              <p>{times.length === 1 ? '未检测到明显切换，保留为 1 段' : `识别出 ${times.length} 个片段`} · 共 {seconds(total)} 秒</p>
              <div className="my-3 flex flex-wrap gap-2">{times.map((time, i) => <span key={i} className="rounded-sm bg-accent-soft px-3 py-2 text-xs text-accent">片段 {i + 1} · {seconds(time)}s</span>)}</div>
              <p className="text-xs leading-5 text-warning">应用后会替换当前片段和素材，每段的最短、最长时长均设为识别值。{total > limit && `总时长已超过 ${seconds(limit)} 秒，请在应用后调整成片上限。`}</p>
            </div>
          ) : name && <p className="mt-4 text-sm text-accent" role="status">正在分析镜头节奏… {progress}%</p>}
      </ModalBody>
      <ModalFoot><Btn v="ghost" onClick={onClose}>取消</Btn><Btn disabled={!times.length} onClick={() => onApply(times)}>替换并应用分段</Btn></ModalFoot>
    </Modal>
  )
}
