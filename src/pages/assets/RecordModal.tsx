import { useEffect, useRef, useState } from 'react'
import { Btn, CheckIcon, Modal, ModalBody, ModalFoot, TitleHead, toast } from '@/aurora-kit'
import { usePlayer } from '@/pages/toolbox/record/audio'
import { Studio, type StudioPhase } from '@/pages/toolbox/record/Studio'
import { nextName, type Take } from '@/pages/toolbox/record/store'
import { addAssets } from './store'

/**
 * 素材库 · 在线录音弹窗：内容与交互同百宝箱 / 在线录音的录音工作台（Studio），保存按钮位于弹窗底部。
 * 录制完成后可保存，新增一条音色素材到当前目录。仅在待录制时响应 Esc 与遮罩关闭，避免误触丢失录音。
 */
export default function RecordModal({ open, parent, place, onClose, onSaved }: { open: boolean; parent: string | null; /** 保存位置（当前目录路径） */ place: string; onClose: () => void; onSaved?: () => void }) {
  const player = usePlayer()
  const [phase, setPhase] = useState<StudioPhase>('idle')
  const [take, setTake] = useState<Take | null>(null)
  const saved = useRef(false)
  useEffect(() => {
    if (open) (setPhase('idle'), setTake(null), (saved.current = false))
  }, [open])

  const close = () => {
    player.stop()
    // 未保存的本地录音：释放 blob
    if (take?.file && !saved.current) URL.revokeObjectURL(take.file)
    onClose()
  }
  const save = () => {
    if (!take) return
    const name = take.name ?? nextName()
    addAssets([{ root: 'material', parent, kind: 'voice', name, desc: take.text, file: take.file, duration: take.duration, format: take.ext.toUpperCase(), lang: '中文', wave: take.wave }])
    saved.current = true
    onSaved?.()
    toast.success(`「${name}」已保存至「${place}」`)
    close()
  }

  return (
    <Modal open={open} onClose={close} size="lg" label="在线录音" dismissible={phase === 'idle'}>
      <TitleHead title="在线录音" />
      <ModalBody>
        <Studio
          bare
          player={player}
          onPhase={(k, t) => {
            setPhase(k)
            setTake(t ?? null)
          }}
        />
      </ModalBody>
      <ModalFoot note={take ? `保存至「${place}」` : '录制完成后即可保存'}>
        <Btn v="ghost" onClick={close}>
          取消
        </Btn>
        <Btn disabled={!take} onClick={save}>
          <CheckIcon size={16} />
          保存
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
