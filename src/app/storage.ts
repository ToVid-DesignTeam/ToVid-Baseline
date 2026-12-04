import { useSpaceId } from './user'

/**
 * 存储空间（演示数据）：按空间独立计算——个人空间单独一份，企业空间为全员共用的一份。
 * 目前只展示用量，不提供扩容；即将用完 / 已满时提醒前往资产库或我的作品删除不需要的内容。
 */
export type StoragePart = { k: string; v: number }
type Storage = { total: number; parts: StoragePart[] }
const parts = (video: number, image: number, audio: number, other: number): StoragePart[] => [
  { k: '视频', v: video },
  { k: '图片', v: image },
  { k: '音频', v: audio },
  { k: '其他', v: other },
]
const DATA: Record<string, Storage> = {
  personal: { total: 100, parts: parts(38.6, 21.4, 8.2, 10) },
  own: { total: 500, parts: parts(142.8, 61.5, 18.3, 14.2) },
  xingye: { total: 1000, parts: parts(386.2, 168.4, 52.6, 34.8) },
  // 演示「即将用完」
  shanhai: { total: 500, parts: parts(268.5, 124.7, 42.1, 24.6) },
  // 演示「已满」
  yuntu: { total: 500, parts: parts(312.5, 128.3, 36.4, 22.8) },
}

/** 用量达到 90% 视为即将用完 */
const WARN_AT = 0.9
export const STORAGE_FULL_TIP = '存储空间已满，可前往资产库或我的作品删除不需要的内容'

export type StorageInfo = Storage & { used: number; pct: number; level: 'ok' | 'warn' | 'full' }
export function storageOf(spaceId: string): StorageInfo {
  const s = DATA[spaceId] ?? DATA.personal
  const used = Math.round(s.parts.reduce((n, p) => n + p.v, 0) * 10) / 10
  const pct = used / s.total
  return { ...s, used, pct, level: pct >= 1 ? 'full' : pct >= WARN_AT ? 'warn' : 'ok' }
}
/** 当前空间的存储用量（切换空间后同步变化） */
export const useStorage = () => storageOf(useSpaceId())
