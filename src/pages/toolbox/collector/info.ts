import { toast } from '@/aurora-kit'

/** 采集插件安装包信息（弹窗与安装教程页共用） */
export const PKG = { version: 'v1.2.0', file: 'tuoying-collector.zip', size: '2.4 MB', browsers: 'Chrome / Edge' }
/** 采集内容的保存位置 */
export const FOLDER = '素材库 / 插件采集'
/** 安装教程页路由（#/toolbox/plugin-guide） */
export const GUIDE_PATH = 'toolbox/plugin-guide'

/** 在新标签页打开安装教程（保留当前站点地址，仅替换 hash 路由） */
export function openGuide() {
  const { origin, pathname, search } = window.location
  window.open(`${origin}${pathname}${search}#/${GUIDE_PATH}`, '_blank', 'noopener')
}

/** 下载安装包（演示：尚未接入真实下载地址） */
export function downloadPlugin(onDone?: () => void) {
  const t = toast.loading('正在准备安装包')
  setTimeout(() => {
    t.update(`${PKG.file} 已开始下载`, 'success')
    onDone?.()
  }, 800)
}
