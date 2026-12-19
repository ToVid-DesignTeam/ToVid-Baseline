import { useEffect, useRef, useState } from 'react'
import { Btn, CheckIcon, Field, Modal, ModalBody, ModalFoot, TitleHead, TriangleAlert, toast } from '@/aurora-kit'
import { usePlayer } from '@/pages/toolbox/record/audio'
import { Studio, type StudioPhase } from '@/pages/toolbox/record/Studio'
import { nextName, type Take } from '@/pages/toolbox/record/store'
import { addAssets, type Asset } from './store'
import { VOICE_GROUPS, VoiceChip, missingTags, voiceTagFields, type VoiceTags } from './UploadMaterialModal'

/**
 * 素材库 · 在线录音（弹窗 / 选择音色抽屉「在线录音」Tab 共用）：内容与交互同百宝箱 / 在线录音的录音工作台（Studio），保存按钮位于底部。
 * 录制完成后在音频卡片上方填写音色名称（必填）、音色描述与音色分类（性别 / 语种 / 年龄段，必选，默认不选），点击保存时校验，新增一条音色素材。
 * 内容变长时弹窗内容区滚动，底部保存按钮始终固定。
 * 仅在待录制时响应 Esc 与遮罩关闭，避免误触丢失录音。
 */
export const NAME_MAX = 40
export const DESC_MAX = 200

/** 音色基础信息表单（在线录音 · 录制完成 / 选择音色抽屉 · 上传音色共用）：音色名称 + 音色描述 + 音色分类（性别 / 语种 / 年龄段） */
export function VoiceMetaForm({
  name,
  onName,
  desc,
  onDesc,
  tags,
  onTags,
  tried,
}: {
  name: string
  onName: (v: string) => void
  desc: string
  onDesc: (v: string) => void
  tags: VoiceTags
  onTags: (v: VoiceTags) => void
  tried: boolean
}) {
  const nameErr = tried && !name.trim()
  const missing = missingTags(tags)
  return (
    <>
      <Field layout="inline" label="音色名称" required value={name} onChange={onName} max={NAME_MAX} placeholder="请输入音色名称" state={nameErr ? 'error' : 'default'} error="请输入音色名称" />
      <Field layout="inline" kind="textarea" rows={2} label="音色描述" value={desc} onChange={onDesc} max={DESC_MAX} placeholder="描述音色特点，如性别、年龄、语气，便于检索与复用" />
      {/* 音色分类：三行标签组，直接展示 */}
      <div role="group" aria-label="音色分类" className={`flex flex-col gap-2.5 rounded-sm bg-surface-2 px-3 py-3 ${tried && missing.length ? 'ring-1 ring-danger' : ''}`}>
        {VOICE_GROUPS.map((g) => (
          <div key={g.key} role="radiogroup" aria-label={g.label} className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-[12px] text-fg-3">
              {g.label}
              <span aria-hidden className="ml-0.5 text-danger">*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {g.options.map((o) => (
                <VoiceChip key={o} on={tags[g.key] === o} onClick={() => onTags({ ...tags, [g.key]: o })}>
                  {o}
                </VoiceChip>
              ))}
            </div>
          </div>
        ))}
        {tried && missing.length > 0 && (
          <span role="alert" className="flex items-center gap-1 text-[12px] text-danger">
            <TriangleAlert size={14} className="shrink-0" />
            请选择{missing.join('、')}
          </span>
        )}
      </div>
    </>
  )
}

export function useVoiceRecorder({ active, parent, place, onClose, onSaved, primaryFirst = false }: { active: boolean; parent: string | null; place: string; onClose: () => void; onSaved?: (a: Asset) => void; primaryFirst?: boolean }) {
  const player = usePlayer()
  const [phase, setPhase] = useState<StudioPhase>('idle')
  const [take, setTake] = useState<Take | null>(null)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [tags, setTags] = useState<VoiceTags>({})
  const [tried, setTried] = useState(false)
  const saved = useRef(false)
  useEffect(() => {
    if (active) (setPhase('idle'), setTake(null), (saved.current = false))
    else player.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
  // 每次进入录制完成（含重新录制后）：名称默认带出自动命名，描述与分类清空，校验状态重置
  const reviewing = phase === 'review'
  useEffect(() => {
    if (!reviewing) return
    setName(take?.name ?? nextName())
    setDesc('')
    setTags({})
    setTried(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewing])
  const missing = missingTags(tags)

  const close = () => {
    player.stop()
    // 未保存的本地录音：释放 blob
    if (take?.file && !saved.current) URL.revokeObjectURL(take.file)
    onClose()
  }
  const save = () => {
    if (!take) return
    const n = name.trim()
    if (!n || missing.length) return setTried(true)
    // 未填写描述时沿用录制文本，便于检索
    const [added] = addAssets([{ root: 'material', parent, kind: 'voice', via: 'record', name: n, desc: desc.trim() || take.text, file: take.file, duration: take.duration, format: take.ext.toUpperCase(), wave: take.wave, ...voiceTagFields(tags) }])
    saved.current = true
    toast.success(`「${n}」已保存至「${place}」`)
    close()
    onSaved?.(added)
  }

  const studio = (
    <Studio
      bare
      player={player}
      review={{
        name: name.trim(),
        top: <VoiceMetaForm name={name} onName={setName} desc={desc} onDesc={setDesc} tags={tags} onTags={setTags} tried={tried} />,
      }}
      onPhase={(k, t) => {
        setPhase(k)
        setTake(t ?? null)
      }}
    />
  )
  const note = take ? `保存至「${place}」` : '录制完成后即可保存'
  const cancelAction = <Btn key="cancel" v="ghost" onClick={close}>取消</Btn>
  const saveAction = (
    <Btn key="save" disabled={!take} onClick={save}>
      <CheckIcon size={16} />
      保存
    </Btn>
  )
  const actions = primaryFirst ? [saveAction, cancelAction] : [cancelAction, saveAction]
  return { phase, close, studio, note, actions }
}

export default function RecordModal({ open, parent, place, onClose, onSaved }: { open: boolean; parent: string | null; /** 保存位置（当前目录路径） */ place: string; onClose: () => void; onSaved?: () => void }) {
  const rec = useVoiceRecorder({ active: open, parent, place, onClose, onSaved })
  return (
    <Modal open={open} onClose={rec.close} size="lg" label="在线录音" dismissible={rec.phase === 'idle'}>
      <TitleHead title="在线录音" />
      <ModalBody>{rec.studio}</ModalBody>
      <ModalFoot note={rec.note}>{rec.actions}</ModalFoot>
    </Modal>
  )
}
