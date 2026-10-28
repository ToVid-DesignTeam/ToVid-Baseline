import { Field, Mic } from '@/aurora-kit'
import { SectionTitle, ShotCard } from '../element/ActEditor'
import type { Analysis } from '../element/Workshop'
import type { Act } from '../element/workshopData'

/** 整段视频信息：取所选分镜的画面 / 场景 / 口播汇总 */
export function wholeAct(data: Analysis, acts: Act[]): Act {
  return {
    ...acts[0],
    id: 'whole',
    no: 0,
    name: data.video.name,
    start: 0,
    end: data.video.duration,
    cover: data.video.thumb ?? acts[0]?.cover,
    clip: data.video.file ?? acts[0]?.clip,
    desc: acts.map((a) => a.desc).join('；'),
    scene: [...new Set(acts.map((a) => a.scene))].join('；'),
    voice: acts.map((a) => a.voice).join(''),
  }
}

/** 视频信息卡片（.br-video，批量复刻 / 生成配置共用）：分镜卡片（同元素工坊）+ 修改口播文案（回显原视频口播，可修改） */
export function VideoInfo({ act, voice, onVoice }: { act: Act; voice: string; onVoice: (v: string) => void }) {
  return (
    <section aria-label="视频信息" className="br-video space-y-5 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      <ShotCard act={act} noun="视频" />
      <div>
        <div className="mb-3">
          <SectionTitle icon={Mic} title="修改口播文案" />
        </div>
        {/* 标题已由区块标题承担，隐藏 Field 自带的顶部标签 */}
        <Field kind="textarea" rows={3} className="[&>label]:hidden" value={voice} onChange={onVoice} placeholder="请输入修改后的口播文案..." max={300} />
      </div>
    </section>
  )
}
