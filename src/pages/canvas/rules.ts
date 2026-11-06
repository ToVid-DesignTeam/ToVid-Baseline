import type { CEdge, CNode, NodeType } from './types'

/**
 * 画布节点引用规则：key 为接收输入的节点类型，值为可接入（可作为参考）的上游节点类型。
 * 未列出的类型（触发器 / 智能体 / 条件等流程节点）不限制。
 */
export const ACCEPTS: Partial<Record<NodeType, NodeType[]>> = {
  text: ['text', 'script'],
  script: ['text', 'script'],
  image: ['text', 'script', 'image'],
  avatar: ['text', 'script', 'image', 'avatar'],
  audio: ['text', 'script', 'audio'],
  video: ['text', 'script', 'image', 'avatar', 'audio', 'video'],
}

/** 视频节点引用视频素材的上限 */
export const VIDEO_REF_MAX = 3
export const VIDEO_REF_SEC = 15

export const accepts = (to: NodeType, from: NodeType) => !ACCEPTS[to] || ACCEPTS[to]!.includes(from)

const durOf = (n: CNode) => (n.content?.kind === 'video' ? n.content.duration : 0)

export type LinkCheck = { ok: true } | { ok: false; kind: 'type' | 'limit'; reason: string }

/** 检查 from → to 是否可连接：类型规则 + 视频素材数量 / 时长限制（已存在的同一连线视为可连接） */
export function canLink(from: CNode, to: CNode, nodes: CNode[], edges: CEdge[]): LinkCheck {
  if (from.id === to.id) return { ok: false, kind: 'type', reason: '不能连接到自身' }
  if (!accepts(to.type, from.type)) return { ok: false, kind: 'type', reason: '该节点不支持接入此类型内容' }
  if (edges.some((e) => e.from === from.id && e.to === to.id)) return { ok: true }
  if (to.type === 'video' && from.type === 'video') {
    const vids = edges.filter((e) => e.to === to.id).map((e) => nodes.find((n) => n.id === e.from)).filter((n): n is CNode => n?.type === 'video')
    if (vids.length >= VIDEO_REF_MAX) return { ok: false, kind: 'limit', reason: `最多选择${VIDEO_REF_MAX}个视频素材` }
    const total = vids.reduce((s, n) => s + durOf(n), 0) + durOf(from)
    if (total > VIDEO_REF_SEC) return { ok: false, kind: 'limit', reason: `视频素材时长不能超过${VIDEO_REF_SEC}S` }
  }
  return { ok: true }
}
