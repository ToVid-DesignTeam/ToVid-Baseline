import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Btn, ChevronDown, Eye, EyeOff, FIELD_GAP, Field, Info, Modal, ModalBody, ModalFoot, TabHead, Tag, TipHead, TitleHead, UserPlus, toast } from '@/aurora-kit'
import { goRecharge } from '@/app/recharge'
import TierEmblem from '@/app/TierEmblem'
import { Ledger, buildLedger, type Entry } from './Beans'
import { BeansCard, DataTable, GlassBtn, LinkBtn, fmtTime, type Col } from './parts'

/** 团队套餐（演示）：旗舰版 8 个席位（含主账号）；已用席位 = 成员数 */
const PLAN = { name: '旗舰版', tier: '旗舰' as const, seats: 8 }
/** 团队影豆（演示）：剩余 = 赠送 + 会员 + 充值 */
const TEAM_BEANS = { gift: 200, member: 23377, recharge: 9300, total: 35500 }

const h = (n: number) => Date.now() - n * 3600_000
const RAW: Omit<Entry, 'id' | 'snapshot'>[] = [
  { dir: 'spend', biz: '批量复刻', detail: '生成视频 · 618 跑鞋爆款复刻（3 条）', status: '已完成', at: h(0.2), amount: 120, source: ['充值'], children: [{ name: '复刻视频 1 · 9:16', amount: 40 }, { name: '复刻视频 2 · 9:16', amount: 40 }, { name: '复刻视频 3 · 3:4', amount: 40 }] },
  { dir: 'spend', biz: '数字人', detail: '生成数字人形象 · 小王（知性女声）', status: '已完成', at: h(0.6), amount: 5, source: ['充值'] },
  { dir: 'spend', biz: '自主创作', detail: '生成视频 · 玫瑰果油种草口播', status: '已完成', at: h(1.1), amount: 50, source: ['充值'] },
  { dir: 'spend', biz: '爆款拆解', detail: '拆解：保温杯开箱测评节奏分析', status: '已完成', at: h(1.4), amount: 2, source: ['充值'] },
  { dir: 'spend', biz: '切片裂变', detail: '生成视频 · 城市夜景长视频切片（3 条）', status: '已完成', at: h(2.2), amount: 426, source: ['赠送', '会员'], children: [{ name: '裂变视频 1 · 开场', amount: 142 }, { name: '裂变视频 2 · 车流', amount: 142 }, { name: '裂变视频 3 · 高楼', amount: 142 }] },
  { dir: 'spend', biz: '逆向工坊', detail: '生成视频 · 街头穿搭逆向复刻', status: '已完成', at: h(3), amount: 70, source: ['赠送'] },
  { dir: 'gain', biz: '团队充值', detail: '订单 OD20260818102233', status: '已到账', at: h(30), amount: 5000, source: ['充值'] },
  { dir: 'spend', biz: '元素工坊', detail: '生成视频 · 精华滴管元素合成', status: '已完成', at: h(52), amount: 60, source: ['会员'] },
  { dir: 'gain', biz: '会员发放', detail: '旗舰版 · 本月团队权益', status: '已到账', at: h(240), amount: 24000, source: ['会员'] },
  { dir: 'gain', biz: '活动赠送', detail: '团队开通礼', status: '已到账', at: h(260), amount: 500, source: ['赠送'] },
]
const LEDGER = buildLedger(RAW, TEAM_BEANS.gift + TEAM_BEANS.member + TEAM_BEANS.recharge, (e, i) => `OD${String(2026082433201 + i * 9137)}`)

/** 团队成员：owner 为主账号（不可删除）；password 仅演示存储 */
type Member = { id: string; name: string; username: string; password: string; createdAt: number; activeAt: number; owner?: boolean }
const SEED: Member[] = [
  { id: 'm1', name: '林深见鹿', username: 'linshen', password: '', createdAt: h(24 * 120), activeAt: h(0.1), owner: true },
  { id: 'm2', name: '周晓雯', username: 'zhou_xw', password: '', createdAt: h(24 * 60), activeAt: h(2.5) },
  { id: 'm3', name: '陈一帆', username: 'chenyf', password: '', createdAt: h(24 * 34), activeAt: h(26) },
  { id: 'm4', name: '许诺', username: 'xunuo2024', password: '', createdAt: h(24 * 9), activeAt: h(24 * 6) },
]
let seq = 0
/** 最近活跃：相对时间（悬浮显示具体时间） */
const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000)
  if (m < 10) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  if (m < 1440) return `${Math.floor(m / 60)} 小时前`
  return `${Math.floor(m / 1440)} 天前`
}

/**
 * 团队管理：套餐席位卡（旗舰版 · 已用 / 总席位，右上「添加成员」邀请 / 创建成员）+ 团队剩余影豆卡，按 3.5 : 6.5 并排；
 * 下方依次为团队成员表格（编辑 / 删除，主账号不可删除）与团队影豆消耗 / 获取明细（与影豆记录同一套表格）。
 */
export default function TeamSection() {
  const [members, setMembers] = useState<Member[]>(SEED)
  // 表单弹窗：'new' 创建成员；Member 编辑该成员
  const [form, setForm] = useState<Member | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Member | null>(null)
  const used = members.length
  const add = () => (used >= PLAN.seats ? toast.warning(`${PLAN.name}席位已满，请升级套餐后添加`) : setForm('new'))
  const save = (v: Pick<Member, 'name' | 'username' | 'password'>) => {
    if (form === 'new') {
      setMembers((l) => [...l, { ...v, id: `m${Date.now().toString(36)}${seq++}`, createdAt: Date.now(), activeAt: Date.now() }])
      toast.success(`已创建成员「${v.name}」`)
    } else if (form) {
      const id = form.id
      setMembers((l) => l.map((m) => (m.id === id ? { ...m, name: v.name, username: v.username, password: v.password || m.password } : m)))
      toast.success('成员信息已更新')
    }
  }
  const cols: Col<Member>[] = [
    {
      key: 'name',
      title: '成员名称',
      cell: (m) => (
        <span className="flex items-center gap-2">
          <span className="font-medium text-fg">{m.name}</span>
          {m.owner && <Tag tone="accent">主账号</Tag>}
        </span>
      ),
    },
    { key: 'username', title: '用户名', cell: (m) => <span className="num text-fg-2">{m.username}</span> },
    { key: 'created', title: '创建时间', cell: (m) => <span className="num text-fg-2">{fmtTime(m.createdAt)}</span> },
    {
      key: 'active',
      title: '最近活跃',
      cell: (m) => (
        <span className="text-fg-2" title={fmtTime(m.activeAt)}>
          {ago(m.activeAt)}
        </span>
      ),
    },
  ]
  return (
    <>
      {/* 席位卡 35% · 团队影豆卡 65% */}
      <div className="grid grid-cols-[3.5fr_6.5fr] gap-4">
        <SeatCard used={used} onAdd={add} />
        <BeansCard team={TEAM_BEANS} />
      </div>

      <DataTable
        cols={cols}
        rows={members}
        min={760}
        empty="还没有团队成员，点击上方「添加成员」邀请或创建"
        action={{
          title: '操作',
          w: 'w-[120px]',
          align: 'left',
          cell: (m) => (
            <>
              <LinkBtn tone="accent" onClick={() => setForm(m)}>
                编辑
              </LinkBtn>
              <span title={m.owner ? '主账号不可删除' : undefined}>
                <LinkBtn tone="danger" disabled={m.owner} onClick={() => setDeleting(m)}>
                  删除
                </LinkBtn>
              </span>
            </>
          ),
        }}
      />

      <Ledger ledger={LEDGER} />

      <MemberModal open={!!form} edit={form === 'new' ? null : form} taken={members.filter((m) => m !== form).map((m) => m.username)} onClose={() => setForm(null)} onSave={save} />
      <DeleteMemberModal
        member={deleting}
        members={members}
        onClose={() => setDeleting(null)}
        onConfirm={(heir) => {
          const id = deleting?.id
          setMembers((l) => l.filter((m) => m.id !== id))
          toast.success(`已删除成员，任务和作品已迁移至「${heir.name}」`)
        }}
      />
    </>
  )
}

/** 套餐席位卡：结构与影豆卡一致（标题与说明 + 右上「升级」去充值中心 → 大号数字 + 添加成员 + 右侧说明 → 进度条），两卡等高 */
function SeatCard({ used, onAdd }: { used: number; onAdd: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-lg bg-linear-135 from-info to-success px-6 py-5 text-white shadow-[var(--shadow-card)]">
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-white/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-14 -left-10 size-28 rounded-full bg-white/10" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <TierEmblem tier={PLAN.tier} size={32} className="-my-1.5 -ml-1.5" />
            <span className="truncate text-[18px] font-bold">{PLAN.name}</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[12px] text-white/70">
            <Info size={16} className="shrink-0 scale-75" />
            <span className="truncate">
              含主账号在内，团队共拥有 <span className="num">{PLAN.seats}</span> 个席位
            </span>
          </div>
        </div>
        <GlassBtn onClick={() => goRecharge('vip')}>升级</GlassBtn>
      </div>
      <div className="h-8" />
      <div className="relative mt-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex items-end gap-4">
          <div className="num text-[32px] leading-tight font-bold">
            {used}
            <span className="text-white/50"> / {PLAN.seats}</span>
          </div>
          <button type="button" onClick={onAdd} className="mb-1.5 inline-flex items-center gap-1 rounded-xs text-[13px] font-semibold text-white/90 outline-none transition-colors duration-200 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60">
            <UserPlus size={16} />
            添加成员
          </button>
        </div>
        <div className="mb-1 text-[13px] text-white/90">
          当前席位数 · 剩余 <span className="num">{PLAN.seats - used}</span> 个
        </div>
      </div>
      <div role="progressbar" aria-label="已用席位" aria-valuemin={0} aria-valuemax={PLAN.seats} aria-valuenow={used} className="relative mt-2 h-3 overflow-hidden rounded-full bg-white/25 p-0.5">
        <div className="h-full rounded-full bg-white transition-[width] duration-500 ease-[var(--ease-ui8)]" style={{ width: `${(used / PLAN.seats) * 100}%` }} />
      </div>
    </section>
  )
}

/**
 * 添加成员（标题选项卡：手机号邀请 / 创建新账号）与编辑成员共用弹窗；创建 / 编辑表单为成员名称、用户名、密码。
 * 手机号邀请：仅手机号输入框，邀请已注册用户加入企业空间（对方同意后加入，个人空间保留）。
 * 创建时密码必填（8–20 位）；编辑时密码留空表示不修改。用户名为 4–20 位字母、数字或下划线，团队内唯一。
 */
function MemberModal({ open, edit, taken, onClose, onSave }: { open: boolean; edit: Member | null; taken: string[]; onClose: () => void; onSave: (v: Pick<Member, 'name' | 'username' | 'password'>) => void }) {
  const [name, setName] = useState(edit?.name ?? '')
  const [username, setUsername] = useState(edit?.username ?? '')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  // 添加成员：0 手机号邀请 · 1 创建新账号（编辑时只显示表单）
  const [tab, setTab] = useState(0)
  const [phone, setPhone] = useState('')
  // 每次打开时按创建 / 编辑对象重置表单（关闭时保留内容，避免退场动画中清空）
  useEffect(() => {
    if (!open) return
    setName(edit?.name ?? '')
    setUsername(edit?.username ?? '')
    setPassword('')
    setShow(false)
    setTried(false)
    setTab(0)
    setPhone('')
  }, [open, edit])
  const err = {
    name: !name.trim() ? '请输入成员名称' : undefined,
    username: !/^[A-Za-z0-9_]{4,20}$/.test(username) ? '用户名为 4–20 位字母、数字或下划线' : taken.includes(username) ? '该用户名已被使用' : undefined,
    password: (edit ? password && (password.length < 8 || password.length > 20) : password.length < 8 || password.length > 20) ? '密码为 8–20 位' : undefined,
  }
  const inviting = !edit && tab === 0
  const phoneErr = !/^1\d{10}$/.test(phone) ? '请输入 11 位手机号' : undefined
  const submit = () => {
    setTried(true)
    if (inviting) {
      if (phoneErr) return
      toast.success(`已向 ${phone.replace(/^(\d{3})\d{4}/, '$1****')} 发送邀请，对方同意后加入企业空间`)
      return onClose()
    }
    if (err.name || err.username || err.password) return
    onSave({ name: name.trim(), username, password })
    onClose()
  }
  const st = (e?: string) => (tried && e ? 'error' : 'default')
  const title = edit ? '编辑成员' : '添加团队成员'
  return (
    <Modal open={open} onClose={onClose} size="md" label={title}>
      {edit ? <TitleHead title={title} /> : <TabHead tabs={['手机号邀请', '创建新账号']} value={tab} onChange={(i) => (setTab(i), setTried(false))} />}
      <ModalBody>
        {inviting ? (
          <div key="invite" className="anim-fade-up grid" style={{ rowGap: FIELD_GAP }}>
            <Field label="手机号" required value={phone} onChange={setPhone} format={(v) => v.replace(/\D/g, '').slice(0, 11)} inputMode="numeric" placeholder="输入对方注册时使用的手机号" state={st(phoneErr)} error={phoneErr} />
            <p className="flex items-start gap-1.5 text-[12px] leading-5 text-fg-3">
              <Info size={16} className="mt-0.5 shrink-0 scale-[0.85]" />
              通过手机号邀请已注册用户。对方同意后加入企业空间，个人空间保留。
            </p>
          </div>
        ) : (
        <div key="form" className="anim-fade-up grid" style={{ rowGap: FIELD_GAP }}>
          <Field label="成员名称" required value={name} onChange={setName} placeholder="输入成员名称" max={20} state={st(err.name)} error={err.name} />
          <Field label="用户名" required value={username} onChange={setUsername} format={(v) => v.replace(/\s/g, '')} placeholder="字母、数字或下划线，用于登录" max={20} autoComplete="off" state={st(err.username)} error={err.username} />
          <Field
            label="密码"
            required={!edit}
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            placeholder={edit ? '留空则不修改密码' : '设置 8–20 位登录密码'}
            state={st(err.password)}
            error={err.password}
            suffix={
              <Btn type="button" v="ghost" s="sm" aria-label={show ? '隐藏密码' : '显示密码'} title={show ? '隐藏密码' : '显示密码'} onClick={() => setShow((x) => !x)} className="mr-1 !size-8 !px-0 !text-fg-3 hover:!text-fg">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </Btn>
            }
          />
        </div>
        )}
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn onClick={submit}>{edit ? '保存' : inviting ? '发送邀请' : '创建'}</Btn>
      </ModalFoot>
    </Modal>
  )
}

/** 删除成员：选择团队中的另一位成员作为交接人，被删成员的任务和作品迁移到交接人账号（企业成员只共享资产库） */
function DeleteMemberModal({ member, members, onClose, onConfirm }: { member: Member | null; members: Member[]; onClose: () => void; onConfirm: (heir: Member) => void }) {
  const [heir, setHeir] = useState('')
  const [tried, setTried] = useState(false)
  useEffect(() => {
    if (!member) return
    setHeir('')
    setTried(false)
  }, [member])
  const others = members.filter((m) => m.id !== member?.id)
  const label = (m: Member) => `${m.name}（${m.username}）`
  const target = others.find((m) => label(m) === heir)
  const submit = () => {
    setTried(true)
    if (!target) return
    onConfirm(target)
    onClose()
  }
  return (
    <Modal open={!!member} onClose={onClose} size="md" label="删除成员">
      <TipHead tone="danger" title="删除成员？" />
      <ModalBody>
        <div className="grid" style={{ rowGap: FIELD_GAP }}>
          <p className="text-[14px] leading-6 text-fg-2">「{member?.name ?? ''}」将被移出团队并释放 1 个席位。请选择交接人，删除后该成员的任务和作品将迁移到交接人账号下。</p>
          <HeirSelect value={heir} onChange={setHeir} options={others.map(label)} error={tried && !target} />
          <p className="flex items-start gap-1.5 text-[12px] leading-5 text-fg-3">
            <Info size={16} className="mt-0.5 shrink-0" />
            企业成员之间只共享资产库，任务和作品归属个人账号，因此需要交接。
          </p>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn v="danger" onClick={submit}>
          删除并交接
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/**
 * 交接人下拉：外观与弹窗内嵌标签的下拉框一致；选项菜单渲染到 body 并固定定位在框体下方（空间不足时向上），
 * 不受弹窗内容区高度与滚动裁切限制。
 */
function HeirSelect({ value, onChange, options, error }: { value: string; onChange: (v: string) => void; options: string[]; error?: boolean }) {
  const btn = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  useLayoutEffect(() => {
    if (!open || !btn.current) return setPos(null)
    const r = btn.current.getBoundingClientRect()
    const h = menu.current?.offsetHeight ?? 0
    const top = r.bottom + 4 + h > window.innerHeight - 8 && r.top - 4 - h >= 8 ? r.top - 4 - h : r.bottom + 4
    setPos({ left: r.left, top, width: r.width })
  }, [open])
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !btn.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && setOpen(false)
    const close = () => setOpen(false)
    window.addEventListener('mousedown', off)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('mousedown', off)
      window.removeEventListener('resize', close)
    }
  }, [open])
  return (
    <div className="min-w-0">
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center rounded-sm border bg-surface-2 text-left text-[14px] text-fg transition-all duration-200 ease-[var(--ease-ui8)] ${open ? 'border-accent shadow-[var(--shadow-focus)]' : error ? 'border-danger' : 'border-line hover:border-line-2'}`}
      >
        <span className="shrink-0 pl-3 whitespace-nowrap text-fg-3">
          交接人<span className="text-danger"> *</span>
        </span>
        <span className="ml-3 h-5 w-px shrink-0 bg-fg-3/30" />
        <span className={`min-w-0 flex-1 truncate pl-2.5 ${value ? '' : 'text-fg-3'}`}>{value || '选择团队成员'}</span>
        <ChevronDown size={16} className={`mr-3 shrink-0 text-fg-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {error && <p className="mt-1.5 text-[12px] text-danger">请选择交接人</p>}
      {open &&
        createPortal(
          <div ref={menu} role="listbox" className={`fixed z-[1100] max-h-60 overflow-y-auto rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)] ${pos ? 'anim-fade-up' : 'invisible'}`} style={pos ?? { left: 0, top: 0 }}>
            {options.map((o) => (
              <button
                key={o}
                role="option"
                aria-selected={o === value}
                onClick={() => (onChange(o), setOpen(false))}
                className={`flex h-9 w-full items-center rounded-xs px-3 text-left text-[14px] transition-colors hover:bg-surface-2 ${o === value ? 'text-accent' : 'text-fg'}`}
              >
                {o}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  )
}
