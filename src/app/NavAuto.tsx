import { useEffect, useRef } from 'react'
import { useGrid } from '@/aurora-kit/grid-kit'

/** 二级及以下页面自动收起导航，返回一级页面时自动展开（仅推挤式宽屏） */
export default function NavAuto({ depth }: { depth: number }) {
  const g = useGrid()
  const ref = useRef(g)
  ref.current = g
  const first = useRef(true)
  useEffect(() => {
    const cur = ref.current
    if (first.current) {
      first.current = false
      if (depth === 0) return
    }
    if (depth > 0) cur.setNavOpen(false)
    else if (cur.mode === 'wide') cur.setNavOpen(true)
  }, [depth])
  return null
}
