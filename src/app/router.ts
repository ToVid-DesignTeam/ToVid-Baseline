import { useEffect, useState } from 'react'

/** 轻量 hash 路由（项目禁止安装依赖）：URL 形如 #/canvas/all/<folderId> */
const readPath = () =>
  window.location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent)

/** 跳转：navigate('canvas') 或 navigate('canvas/edit/c1') */
export function navigate(path: string) {
  window.location.hash = `/${path}`
}

function usePath() {
  const [path, setPath] = useState(readPath)
  useEffect(() => {
    const on = () => setPath(readPath())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}

/** 当前一级路由 id（不在 valid 中时回退 fallback） */
export function useRoute(fallback: string, valid: string[]) {
  const id = usePath()[0]
  return id && valid.includes(id) ? id : fallback
}

/** 当前模块内的子路径，如 #/canvas/all/f1 → ['all', 'f1'] */
export function useSubPath() {
  return usePath().slice(1)
}
