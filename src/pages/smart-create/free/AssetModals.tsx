import { useState } from 'react'
import { Btn, CreditBtn, FIELD_GAP, Field, Modal, ModalBody, ModalFoot, TitleHead, X } from '@/aurora-kit'
import { AI_IMAGE_COST } from '@/pages/assets/AiImageModal'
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
