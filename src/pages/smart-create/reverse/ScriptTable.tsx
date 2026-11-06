import { Fragment, useRef, useState } from 'react'
import { Grid3x3, MediaBlank, Modal, Play, Tag, X } from '@/aurora-kit'
import { fmtSec } from '../element/analyze'
import type { Act } from '../element/workshopData'
import { TONE, td as baseTd, th } from '../element/WorkshopModals'
import { ScriptView } from './ScriptEditor'
import { boundMats, hiddenIn, lineNames, type BindEl, type Mat, type Scripts } from './script'

/**
 * 分镜拆解表（逆向工坊 / 自主创作 v2 · 全局绑定元素标题栏打开）：按片段合并单元格，逐镜列出镜号、时间轴、画面描述与口播；
 * 内容直接读取当前片段脚本（随脚本编辑实时变化），已替换元素为该片段出现的绑定元素及其绑定素材。
 */
/** 单元格：在共用样式上补纵向分割线（左边线，首列除外）；垂直对齐由各列指定 */
const td = `${baseTd.replace('align-top', '')} border-l border-line`
const top = `${td} align-top`
/** 合并单元格（片段 / 片段视频 / 已替换元素）：垂直居中 */
const mid = `${td} align-middle`
/** 首列（片段）：无左边线，垂直居中 */
const first = `${baseTd.replace('align-top', '')} align-middle`

export function ScriptTableModal({ open, onClose, acts, scripts, els, mats }: { open: boolean; onClose: () => void; acts: Act[]; scripts: Scripts; els: BindEl[]; mats: Mat[] }) {
  const all = acts.flatMap((a) => scripts[a.id] ?? [])
  const names = lineNames(all)
  return (
    <Modal open={open} onClose={onClose} variant="media" label="分镜拆解表">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <h3 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.015em]">
            <Grid3x3 size={18} className="text-accent" />
            分镜拆解表
          </h3>
        </div>
        <button onClick={onClose} aria-label="关闭" className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
          <X size={16} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[1040px] border-separate border-spacing-0">
          <thead>
            <tr>
              {['片段', '片段视频', '镜号', '时间轴', '画面描述', '口播', '已替换元素'].map((h, i) => (
                <th key={h} className={`${th} ${i ? 'border-l border-line' : ''} ${i < 2 ? 'text-center' : ''}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {acts.map((a) => {
              const shots = scripts[a.id] ?? []
              const inAct = els.filter((e) => e.acts.includes(a.id))
              const n = Math.max(1, shots.length)
              return (
                <Fragment key={a.id}>
                  {shots.map((s, i) => (
                    <tr key={s.no}>
                      {i === 0 && (
                        <>
                          <td rowSpan={n} className={`${first} w-[120px] text-center whitespace-nowrap`}>
                            <div className="font-semibold text-fg">片段 {String(a.no).padStart(2, '0')}</div>
                            <div className="text-[12px] text-fg-3">{a.name}</div>
                            <div className="num mt-1 text-[12px] text-fg-3">
                              {fmtSec(shots[0].start)} - {fmtSec(shots[shots.length - 1].end)}
                            </div>
                          </td>
                          <td rowSpan={n} className={`${mid} w-[152px] text-center [&>*]:mx-auto`}>
                            <ClipCell act={a} />
                          </td>
                        </>
                      )}
                      <td className={`${top} num font-semibold whitespace-nowrap text-accent`}>S{String(s.no).padStart(2, '0')}</td>
                      <td className={`${top} num whitespace-nowrap text-fg-2`}>
                        {fmtSec(s.start)} - {fmtSec(s.end)}
                      </td>
                      <td className={`${top} min-w-[220px] text-fg-2`}>
                        <ScriptView text={s.desc} shots={all} els={els} mats={mats} hidden={hiddenIn(s, 'desc')} />
                        {s.camera && <div className="mt-1 text-[12px] text-fg-3">{s.camera}</div>}
                      </td>
                      <td className={`${top} min-w-[200px] font-medium text-fg`}>
                        {s.lines.length ? (
                          s.lines.map((l) => (
                            <div key={l.id} title={names.get(l.id)}>
                              <ScriptView text={l.text} shots={all} els={els} mats={mats} hidden={hiddenIn(s, l.id)} />
                            </div>
                          ))
                        ) : (
                          <span className="font-normal text-fg-3">—</span>
                        )}
                      </td>
                      {i === 0 && (
                        <td rowSpan={n} className={`${mid} w-[240px]`}>
                          <ul className="space-y-1.5">
                            {inAct.map((e) => {
                              const m = boundMats(e, mats).map((x) => x.name).join('、')
                              return (
                                <li key={e.id} className="flex min-w-0 items-center gap-1.5 text-[12px]">
                                  <Tag tone={TONE[e.type]}>{e.typeName}</Tag>
                                  <span className="truncate text-fg-2" title={e.name}>
                                    {e.name}
                                  </span>
                                  <span className="text-fg-3">→</span>
                                  <span className={`truncate ${m ? 'font-medium text-fg' : 'text-fg-3'}`} title={m || undefined}>
                                    {m || '未替换'}
                                  </span>
                                </li>
                              )
                            })}
                            {!inAct.length && <li className="text-[12px] text-fg-3">—</li>}
                          </ul>
                        </td>
                      )}
                    </tr>
                  ))}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

/** 片段视频：封面 + 播放按钮，点击在单元格内播放原片段 */
function ClipCell({ act }: { act: Act }) {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  if (!act.clip) return <div className="aspect-video w-32 overflow-hidden rounded-sm bg-surface-2">{act.cover ? <img src={act.cover} alt="" className="size-full object-cover" /> : <MediaBlank size={24} />}</div>
  const toggle = () => {
    const v = video.current
    if (!v) return
    if (v.paused) void v.play()
    else v.pause()
  }
  return (
    <button type="button" onClick={toggle} aria-label={`${playing ? '暂停' : '播放'}片段 ${act.no}`} className="group/v relative block aspect-video w-32 overflow-hidden rounded-sm bg-surface-2">
      <video ref={video} src={act.clip} poster={act.cover} muted playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} className="size-full object-cover" />
      {!playing && (
        <span className="absolute top-1/2 left-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45 pl-0.5 text-white backdrop-blur-sm transition-transform duration-200 group-hover/v:scale-110">
          <Play size={14} variant="solid" />
        </span>
      )}
    </button>
  )
}
