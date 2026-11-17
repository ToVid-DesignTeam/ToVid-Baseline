import { useEffect, useRef, useState } from 'react'
import { Btn, CreditBtn, FIELD_GAP, Field, Modal, ModalBody, ModalFoot, Pause, Play, Plus, RefreshCw, Tag, TitleHead, X, toast } from '@/aurora-kit'
import { AI_IMAGE_COST } from '@/pages/assets/AiImageModal'
import { VoiceDrawer, type Voice } from '@/pages/assets/CreateHumanModal'
import type { Asset } from '@/pages/assets/store'
import { ASSET_TYPES, TYPE_NAME, type AssetType, type BindAsset, type Binding } from './assets'

/* ================= AI 生图（场景 / 道具 / 锚定帧） ================= */

/** hint 为默认画面描述（取关联分镜的画面剧情）；生成完成后自动绑定到该资产 */
export function AiBindModal({ asset, hint, onClose, onGenerate }: { asset: BindAsset | null; hint: string; onClose: () => void; onGenerate: (name: string, desc: string) => void }) {
  return (
    <Modal open={!!asset} onClose={onClose} size="md" label="AI生图">
      {asset && <AiBindForm key={asset.id} asset={asset} hint={hint} onClose={onClose} onGenerate={onGenerate} />}
    </Modal>
  )
}

function AiBindForm({ asset, hint, onClose, onGenerate }: { asset: BindAsset; hint: string; onClose: () => void; onGenerate: (name: string, desc: string) => void }) {
  const [name, setName] = useState(asset.name)
  const [desc, setDesc] = useState(hint)
  return (
    <>
      <TitleHead title={`AI生图 · ${TYPE_NAME[asset.type]}「${asset.name}」`} right={<CloseBtn onClose={onClose} />} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <Field label="图片标题" required max={40} value={name} onChange={setName} placeholder="为生成的图片命名" />
        <Field kind="textarea" rows={6} label="画面描述" required max={500} value={desc} onChange={setDesc} placeholder="描述画面主体、场景、光线与构图" />
        <p className="text-[12px] text-fg-3">生成完成后自动绑定到该资产，生成期间可继续编辑其他内容</p>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <CreditBtn label="生成并绑定" cost={AI_IMAGE_COST} disabled={!name.trim() || !desc.trim()} onClick={() => onGenerate(name.trim(), desc.trim())} />
      </ModalFoot>
    </>
  )
}

/* ================= 选择商品图片（第一步所选商品的图片） ================= */

export function ProductPhotoModal({ open, asset, product, onClose, onBind }: { open: boolean; asset: BindAsset | null; product: Asset; onClose: () => void; onBind: (b: Binding) => void }) {
  return (
    <Modal open={open} onClose={onClose} size="lg" label="选择商品图片">
      {open && asset && <PhotoGrid key={asset.id} product={product} onClose={onClose} onBind={onBind} />}
    </Modal>
  )
}

function PhotoGrid({ product, onClose, onBind }: { product: Asset; onClose: () => void; onBind: (b: Binding) => void }) {
  const photos = product.photos?.length ? product.photos : product.src ? [{ src: product.src, view: '主图' }] : []
  const [cur, setCur] = useState(0)
  const p = photos[cur]
  return (
    <>
      <TitleHead title={`选择商品图片 · ${product.name}`} right={<CloseBtn onClose={onClose} />} />
      <ModalBody>
        {photos.length ? (
          <div role="radiogroup" aria-label="商品图片" className="grid grid-cols-4 gap-3">
            {photos.map((ph, i) => (
              <Btn key={`${ph.src}:${i}`} v="ghost" role="radio" aria-checked={i === cur} aria-label={ph.view} onClick={() => setCur(i)} className={`!h-auto flex-col !items-stretch gap-2 !p-1.5 ${i === cur ? '!bg-accent-soft ring-2 ring-accent' : ''}`}>
                <img src={ph.src} alt={ph.view} className="aspect-square w-full rounded-sm object-cover" />
                <span className={`truncate text-center text-[12px] ${i === cur ? 'text-accent' : 'text-fg-2'}`}>{ph.view}</span>
              </Btn>
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-[13px] text-fg-3">该商品暂无图片，请使用本地上传</p>
        )}
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!p} onClick={() => p && onBind({ name: `${product.name} · ${p.view}`, thumb: p.src, src: p.src, from: 'product' })}>
          确认绑定
        </Btn>
      </ModalFoot>
    </>
  )
}

function CloseBtn({ onClose }: { onClose: () => void }) {
  return (
    <Btn v="ghost" s="sm" aria-label="关闭" title="关闭" onClick={onClose} className="-mr-2 !w-8 !px-0 !text-fg-3 hover:!text-fg">
      <X size={16} />
    </Btn>
  )
}

/* ================= 编辑数字人 ================= */

export function DigitalHumanEditModal({ asset, onClose, onSave }: { asset: BindAsset | null; onClose: () => void; onSave: (binding: Binding) => void }) {
  return (
    <Modal open={!!asset} onClose={onClose} size="md" label="编辑数字人">
      {asset?.bind && <DigitalHumanEditForm key={asset.id} asset={asset} onClose={onClose} onSave={onSave} />}
    </Modal>
  )
}

function DigitalHumanEditForm({ asset, onClose, onSave }: { asset: BindAsset; onClose: () => void; onSave: (binding: Binding) => void }) {
  const original = asset.bind!
  const [name, setName] = useState(original.name)
  const desc = original.desc?.trim() || '二十多岁的亚洲男性黑色蓬松短发，细框圆眼镜，米色衬衫配白色长裤，斯文温和，适合知识讲解与读书分享'
  const [voice, setVoice] = useState<Voice | null>(original.voice ? { id: original.voiceId ?? `voice:${asset.id}`, name: original.voice, file: original.voiceFile } : null)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const stopPreview = () => {
    audio.current?.pause()
    audio.current = null
    window.speechSynthesis?.cancel()
    setPlaying(false)
  }
  useEffect(() => stopPreview, [])
  useEffect(() => void stopPreview(), [voice?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const togglePreview = () => {
    if (playing) return stopPreview()
    if (!voice) return
    setPlaying(true)
    if (voice.file) {
      const player = new Audio(voice.file)
      player.onended = stopPreview
      player.onerror = () => (stopPreview(), toast.warning('当前音色暂时无法试听'))
      audio.current = player
      void player.play().catch(() => (stopPreview(), toast.warning('当前音色暂时无法试听')))
      return
    }
    if (!window.speechSynthesis) return void (stopPreview(), toast.info(`当前音色：${voice.name}`))
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(`你好，我是${name.trim() || original.name}，很高兴为你介绍今天的内容。`)
    utterance.lang = 'zh-CN'
    utterance.onend = stopPreview
    utterance.onerror = stopPreview
    window.speechSynthesis.speak(utterance)
  }
  return (
    <>
      <TitleHead title="编辑数字人" right={<CloseBtn onClose={onClose} />} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-md bg-surface-2 p-4">
          <div>
            <dt className="text-[12px] text-fg-3">形象风格</dt>
            <dd className="mt-1 text-[14px] text-fg">{original.look ?? '写实'}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-fg-3">年龄段</dt>
            <dd className="mt-1 flex items-center gap-2 text-[14px] text-fg">
              {original.age ?? '青年'}
              <Tag tone={original.gender?.includes('女') ? 'pink' : 'blue'}>{original.gender ?? '未知'}</Tag>
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[12px] text-fg-3">描述</dt>
            <dd className="mt-1 text-[14px] leading-relaxed text-fg">{desc}</dd>
          </div>
        </dl>
        <Field label="名称" required max={40} value={name} onChange={setName} placeholder="请输入数字人名称" />
        <section aria-label="音色" className="rounded-md bg-surface-2 p-4">
          <div className={`flex items-center gap-2 ${voice ? 'mb-3' : ''}`}>
            <span className="text-[14px] font-semibold text-fg">音色</span>
            <Tag tone={voice ? 'success' : 'danger'}>{voice ? '已绑定' : '未绑定'}</Tag>
            {!voice && (
              <Btn v="outline" s="sm" onClick={() => setVoiceOpen(true)} className="ml-auto !border-accent !text-accent hover:!border-accent">
                <Plus size={16} />
                绑定音色
              </Btn>
            )}
          </div>
          {voice ? (
            <div className="flex items-center gap-3 rounded-sm bg-surface-3 px-3 py-3">
              <span className="size-2 shrink-0 rounded-full bg-success" />
              <span className="min-w-0 flex-1 truncate text-[13px] text-fg-2">{voice.name}</span>
              <Btn v="ghost" s="sm" onClick={togglePreview}>
                {playing ? <Pause size={16} /> : <Play size={16} />}
                {playing ? '停止' : '试听'}
              </Btn>
              <Btn v="ghost" s="sm" onClick={() => setVoiceOpen(true)}>
                <RefreshCw size={16} />
                更换
              </Btn>
            </div>
          ) : null}
        </section>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          disabled={!name.trim()}
          onClick={() =>
            onSave({
              ...original,
              name: name.trim(),
              desc,
              voice: voice?.name,
              voiceId: voice?.id,
              voiceFile: voice?.file,
            })
          }
        >
          保存
        </Btn>
      </ModalFoot>
      <VoiceDrawer open={voiceOpen} onClose={() => setVoiceOpen(false)} current={voice} onPick={setVoice} />
    </>
  )
}

/* ================= 新增 / 编辑资产 ================= */

export function AssetFormModal({ open, edit, taken, onClose, onSubmit }: { open: boolean; edit: BindAsset | null; taken: (name: string) => boolean; onClose: () => void; onSubmit: (type: AssetType, name: string) => void }) {
  return (
    <Modal open={open} onClose={onClose} size="md" label={edit ? '编辑资产' : '新增资产'}>
      {open && <AssetForm key={edit?.id ?? 'new'} edit={edit} taken={taken} onClose={onClose} onSubmit={onSubmit} />}
    </Modal>
  )
}

function AssetForm({ edit, taken, onClose, onSubmit }: { edit: BindAsset | null; taken: (name: string) => boolean; onClose: () => void; onSubmit: (type: AssetType, name: string) => void }) {
  const [type, setType] = useState<AssetType>(edit?.type ?? 'product')
  const [name, setName] = useState(edit?.name ?? '')
  const n = name.trim()
  const dup = !!n && taken(n)
  const ok = !!n && !dup && (!edit || n !== edit.name || type !== edit.type)
  return (
    <>
      <TitleHead
        title={edit ? '编辑资产' : '新增资产'}
        right={<CloseBtn onClose={onClose} />}
      />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <div role="radiogroup" aria-label="资产类型" className="flex flex-wrap gap-2">
          {ASSET_TYPES.map((t) => (
            <Btn key={t} v="secondary" s="sm" role="radio" aria-checked={type === t} onClick={() => setType(t)} className={`!rounded-full ${type === t ? '!bg-accent-soft !text-accent ring-1 ring-accent/50' : '!text-fg-2'}`}>
              {TYPE_NAME[t]}
            </Btn>
          ))}
        </div>
        <Field label="资产名称" required max={20} value={name} onChange={setName} placeholder="输入资产名称" state={dup ? 'error' : 'default'} error="已有同名资产或识别元素" />
        {edit?.bind && type !== edit.type && <p className="text-[12px] text-warning">修改类型后将解除当前绑定的「{edit.bind.name}」</p>}
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!ok} onClick={() => onSubmit(type, n)}>
          {edit ? '保存' : '创建资产'}
        </Btn>
      </ModalFoot>
    </>
  )
}
