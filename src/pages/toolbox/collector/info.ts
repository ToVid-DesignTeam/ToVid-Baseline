import { toast } from '@/aurora-kit'
import { download } from '@/pages/assets/Modals'

export const PKG = { version: 'v1.2.0', file: 'tuoying-collector.zip', size: '2.4 MB' }
export const FOLDER = '素材库 / 插件采集'

// 发布时将正式安装包 tuoying-collector.zip 放在本目录，未提供时不模拟下载成功。
const packages = import.meta.glob<string>('./*.zip', { eager: true, query: '?url', import: 'default' })

export function downloadPlugin() {
  const url = packages[`./${PKG.file}`]
  if (!url) return toast.info('插件安装包暂未发布，请稍后再试')
  download(url, PKG.file)
}
