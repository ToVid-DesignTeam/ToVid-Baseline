import { fileType, maxDocumentSize } from './model'

export const linkFormats = [
  'ppt', 'epub', 'pdf', 'doc', 'docx', 'txt', 'faq.xlsx', 'markdown', 'md',
  'pptx', 'html', 'xlsx', 'csv', 'jsonl', 'png', 'jpeg', 'webp',
]

export function downloadUrl(value: string) {
  const raw = value.trim()
  if (!/^https?:\/\/[^\s/]/i.test(raw) || /\s/.test(raw)) return
  try {
    const url = new URL(raw)
    if (!url.username && !url.password) return url
  } catch {
    return
  }
}

export function suggestedFile(url: URL | undefined) {
  if (!url) return
  try {
    const file = decodeURIComponent(url.pathname.split('/').pop()!)
    const suffix = fileType(file).toLowerCase()
    if (file.includes('.') && linkFormats.includes(suffix)) {
      return { name: file.slice(0, -suffix.length - 1), suffix }
    }
  } catch {
    // 路径不一定是可解码的文件名，仍可手动填写。
  }
}

export async function downloadDocument(url: URL, name: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok || !response.body) throw new Error('无法下载文件，请检查链接是否有效且无需登录。')
  if (response.headers.get('content-type')?.includes('text/html') && fileType(name) !== 'HTML') {
    throw new Error('链接返回的是网页，请填写文件直链，或选择 html 后缀。')
  }
  const tooLarge = '文件超过 10 MB，请更换链接。'
  if (Number(response.headers.get('content-length')) > maxDocumentSize) throw new Error(tooLarge)
  // 分块下载时可能没有 Content-Length，读取过程中也要执行大小限制。
  const reader = response.body.getReader()
  const chunks: BlobPart[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxDocumentSize) throw new Error(tooLarge)
    chunks.push(value.slice())
  }
  if (!size) throw new Error('文件内容为空，请更换链接。')
  return new File(chunks, name, { type: response.headers.get('content-type') ?? '' })
}
