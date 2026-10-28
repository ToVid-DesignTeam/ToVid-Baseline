import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Panel } from './ui'
import { Btn } from './components'
import { ActivityCard, FEEDBACK, NotifyView, RemindView, ToastView, notify, remind, toast, toneStyle, type Tone } from './feedback'

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=720&q=75`
const AVATAR = img('photo-1664309389073-72bf57cbb8f1')
const ACT = {
  img: img('photo-1620641788421-7a1c342ea42e'),
  tag: '限时活动',
  title: '数字人创作季 · 积分翻倍',
  desc: '活动期间生成数字人视频消耗积分减半，优秀作品可获首页推荐。',
  cta: '立即参与',
}
const TONES: Tone[] = ['success', 'info', 'warning', 'error', 'loading']
const SAMPLE: Record<Tone, string> = { success: '已保存到我的素材', info: '新版本已就绪，刷新后生效', warning: '剩余空间不足 5 GB', error: '上传失败，请检查网络', loading: '正在生成预览…' }

function Spec({ rows }: { rows: [string, string][] }) {
  return (
    <table className="mt-4 w-full text-[13px]">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-t border-line">
            <td className="w-24 py-2.5 pr-4 text-fg-3">{k}</td>
            <td className="py-2.5 text-fg-2">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Stage({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-md bg-bg p-5 ${className}`}>{children}</div>
}

export function Feedback() {
  const [floatAct, setFloatAct] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)

  const runLoading = () => {
    const t = toast.loading('正在导出 4K 视频…')
    setTimeout(() => t.update('导出完成 · 雨夜街景.mp4'), 1600)
  }

  return (
    <div className="g-sec">
      <Panel title="使用原则" meta="全局唯一 · ds/feedback.tsx">
        <div className="grid grid-cols-4 gap-4">
          {[
            ['全局提示', 'toast()', '操作结果的轻量反馈，不打断，自动消失'],
            ['站内消息通知', 'notify()', '异步事件与他人动态，可查看详情，自动消失'],
            ['需确认站内提醒', 'remind()', '必须用户决策的事项，常驻直到做出选择'],
            ['活动信息卡片', '<ActivityCard />', '运营活动与功能推广，用户可关闭'],
          ].map(([t, api, d]) => (
            <div key={t} className="rounded-md bg-surface-2 p-4">
              <div className="text-[14px] font-semibold">{t}</div>
              <code className="mono mt-1 block text-[12px] text-accent">{api}</code>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-3">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-fg-2">
          全站所有信息反馈必须通过上述 API 触发，由根部唯一的 <code className="mono text-accent">&lt;FeedbackHost /&gt;</code> 渲染位置、层级、时长与动效；业务代码禁止自行拼装同类浮层。复制、保存、删除、运行结果等现有反馈均已接入。
        </p>
      </Panel>

      {/* 1. Toast */}
      <Panel title="全局提示 · Toast" meta={`顶部居中 · ${FEEDBACK.toast.duration / 1000}s · 最多 ${FEEDBACK.toast.max} 条`}>
        <Stage className="flex flex-wrap items-start gap-3">
          {TONES.map((t) => (
            <ToastView key={t} tone={t} text={SAMPLE[t]} />
          ))}
        </Stage>
        <div className="mt-4 flex flex-wrap gap-2">
          {TONES.filter((t) => t !== 'loading').map((t) => (
            <Btn key={t} v="secondary" s="sm" onClick={() => toast(SAMPLE[t], t)}>
              {toneStyle[t].label}
            </Btn>
          ))}
          <Btn v="secondary" s="sm" onClick={runLoading}>处理中 → 成功</Btn>
        </div>
        <Spec
          rows={[
            ['位置', `视口顶部居中，距顶 ${FEEDBACK.toast.top}px，新消息在下方堆叠`],
            ['尺寸', '高 40 · 圆角 8 · 最宽 480，单行文本超出截断'],
            ['文案', '14px Regular，陈述结果，不加句号；如“已保存到我的素材”'],
            ['时长', `${FEEDBACK.toast.duration}ms 自动消失；处理中常驻，完成后 update() 为结果状态`],
            ['语义', '成功 / 信息 / 警告 / 错误 / 处理中，仅图标着色，背景统一'],
          ]}
        />
      </Panel>

      {/* 2. Notify + 3. Remind */}
      <div className="g-row" style={{ ['--n' as string]: 12 }}>
        <Panel title="站内消息通知 · Notification" meta={`右上角 · ${FEEDBACK.notify.width}px · ${FEEDBACK.notify.duration / 1000}s`}>
          <Stage className="space-y-3">
            <div style={{ width: FEEDBACK.notify.width }} className="max-w-full space-y-3">
              <NotifyView n={{ title: '视频生成完成', desc: '「雨夜东京 · 赛博街景」已生成，时长 02:48，可前往素材库查看。', tone: 'success', time: '刚刚', action: { label: '查看作品' } }} onClose={() => {}} />
              <NotifyView n={{ title: '凌 评论了你的作品', desc: '“光影层次很棒，能分享一下提示词吗？”', avatar: AVATAR, time: '3 分钟前', action: { label: '回复' } }} onClose={() => {}} />
            </div>
          </Stage>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn v="secondary" s="sm" onClick={() => notify({ title: '视频生成完成', desc: '「雨夜东京 · 赛博街景」已生成，可前往素材库查看。', tone: 'success', time: '刚刚', action: { label: '查看作品', onClick: () => toast.info('打开素材库') } })}>
              系统通知
            </Btn>
            <Btn v="secondary" s="sm" onClick={() => notify({ title: '凌 评论了你的作品', desc: '“光影层次很棒，能分享一下提示词吗？”', avatar: AVATAR, time: '刚刚', action: { label: '回复' } })}>
              用户动态
            </Btn>
          </div>
          <Spec
            rows={[
              ['位置', `右上角，距边 ${FEEDBACK.notify.inset}px，自上而下堆叠，最多 ${FEEDBACK.notify.max} 条`],
              ['结构', '图标 / 头像 36 + 标题 14 Semibold + 时间 + 描述两行 + 一个文字操作'],
              ['时长', `${FEEDBACK.notify.duration}ms 自动消失，鼠标悬停暂停计时，可手动关闭`],
            ]}
          />
        </Panel>

        <Panel title="需确认站内提醒 · Reminder" meta="右上角 · 常驻 · 必须选择">
          <Stage className="space-y-3">
            <div style={{ width: FEEDBACK.notify.width }} className="max-w-full space-y-3">
              <RemindView r={{ title: '会员将于 3 天后到期', desc: '到期后已生成的 4K 素材将无法下载，是否现在续费？', confirm: '立即续费', cancel: '稍后提醒' }} />
              <RemindView r={{ title: '检测到未保存的工作流', desc: '上次编辑于 10 月 24 日 18:32，是否恢复到画布？', confirm: '恢复', cancel: '丢弃', danger: true }} />
            </div>
          </Stage>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Btn v="secondary" s="sm" onClick={async () => setPicked((await remind({ title: '会员将于 3 天后到期', desc: '到期后已生成的 4K 素材将无法下载，是否现在续费？', confirm: '立即续费', cancel: '稍后提醒' })) ? '立即续费' : '稍后提醒')}>
              触发提醒
            </Btn>
            <Btn v="secondary" s="sm" onClick={async () => setPicked((await remind({ title: '检测到未保存的工作流', desc: '是否恢复到画布？', confirm: '恢复', cancel: '丢弃', danger: true })) ? '恢复' : '丢弃')}>
              风险提醒
            </Btn>
            {picked && <span className="text-[12px] text-fg-3">用户选择：<span className="text-fg">{picked}</span></span>}
          </div>
          <Spec
            rows={[
              ['位置', '与站内通知同一队列，右上角'],
              ['标识', '左侧 3px 色条 + 警告图标；不可逆操作使用危险色'],
              ['行为', '不自动消失、无关闭按钮；remind() 返回 Promise<boolean>'],
            ]}
          />
        </Panel>
      </div>

      {/* 4. Activity */}
      <Panel title="活动信息卡片 · Activity" meta="2:1 头图 · 倒计时 · 单一行动">
        <div className="grid grid-cols-[320px_1fr] gap-6">
          <ActivityCard {...ACT} deadline={Date.now() + 2 * 86400e3 + 5 * 3600e3} onCta={() => toast.success('已报名 · 数字人创作季')} onClose={() => {}} />
          <div>
            <Spec
              rows={[
                ['宽度', '内嵌时 320，浮层同宽，固定在右下角距边 24'],
                ['结构', '2:1 头图 + 渐变活动标签 + 倒计时 + 标题 16 Bold + 描述 + 通栏主按钮'],
                ['频次', '同一活动每位用户仅主动弹出一次，关闭后不再出现'],
                ['层级', `低于通知（z ${FEEDBACK.z.activity} < ${FEEDBACK.z.notify}），不遮挡全局提示`],
              ]}
            />
            <div className="mt-4">
              <Btn v="secondary" s="sm" onClick={() => setFloatAct(true)}>右下角弹出</Btn>
            </div>
          </div>
        </div>
      </Panel>

      {floatAct &&
        createPortal(
        <div className="anim-fade-up fixed right-6 bottom-6 w-[320px]" style={{ zIndex: FEEDBACK.z.activity }}>
          <ActivityCard {...ACT} deadline={Date.now() + 2 * 86400e3} onCta={() => (setFloatAct(false), toast.success('已报名 · 数字人创作季'))} onClose={() => setFloatAct(false)} />
        </div>,
          document.body,
        )}
    </div>
  )
}

export default Feedback
