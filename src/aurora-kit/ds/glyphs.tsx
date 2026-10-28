import type { ReactNode } from 'react'

const p: Record<string, ReactNode> = {
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  trash: <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />,
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="18.5" cy="12" r="1.2" fill="currentColor" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  chevR: <path d="m9.5 6 6 6-6 6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  folder: <path d="M3 7.5A2 2 0 0 1 5 5.5h4l2 2h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  folderOpen: (
    <>
      <path d="M3 17V7.5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2V11" />
      <path d="M3 17.5 5.6 12a2 2 0 0 1 1.8-1.1H21l-2.6 7A2 2 0 0 1 16.5 19H5a2 2 0 0 1-2-1.5z" />
    </>
  ),
  file: (
    <>
      <path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z" />
      <path d="M14 3.5V8h4" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-5 4 4 2.5-2.5L20 19" />
    </>
  ),
  figma: (
    <>
      <path d="M9 3.5h3v6H9a3 3 0 0 1 0-6zM12 3.5h3a3 3 0 0 1 0 6h-3zM9 9.5h3v6H9a3 3 0 0 1 0-6zM9 15.5h3v2a3 3 0 1 1-3-2z" />
      <circle cx="15" cy="12.5" r="3" />
    </>
  ),
  font: <path d="m5 19 6-14h2l6 14M7.5 13.5h9" />,
  cube: (
    <>
      <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </>
  ),
  drag: (
    <>
      <circle cx="9" cy="6" r="1.1" fill="currentColor" />
      <circle cx="15" cy="6" r="1.1" fill="currentColor" />
      <circle cx="9" cy="12" r="1.1" fill="currentColor" />
      <circle cx="15" cy="12" r="1.1" fill="currentColor" />
      <circle cx="9" cy="18" r="1.1" fill="currentColor" />
      <circle cx="15" cy="18" r="1.1" fill="currentColor" />
    </>
  ),
}

export function G({ n, size = 15, className = '' }: { n: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>
      {p[n]}
    </svg>
  )
}

/** 行内图标按钮：用于表格操作列、树节点操作 */
export function IconBtn({ n, label, onClick, tone = 'default' }: { n: string; label: string; onClick?: (e: React.MouseEvent) => void; tone?: 'default' | 'danger' | 'accent' }) {
  const t = { default: 'text-fg-3 hover:bg-surface-3 hover:text-fg', danger: 'text-fg-3 hover:bg-danger/15 hover:text-danger', accent: 'text-accent hover:bg-accent-soft' }[tone]
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} className={`grid size-7 shrink-0 place-items-center rounded-xs transition-colors duration-150 ${t}`}>
      <G n={n} size={14} />
    </button>
  )
}
