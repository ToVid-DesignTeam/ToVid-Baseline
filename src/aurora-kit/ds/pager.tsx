import { Btn } from './components'
import { ChevronLeft, ChevronRight } from './icons'

/**
 * Pager — 表格 / 列表底部分页
 * - 总页数 ≤ 7 时全部展示；较多时保留首页、末页与当前页前后各 1 页，其余折叠为省略号
 * - 当前页为主色按钮，其余为 ghost；按钮统一 32 × 32 方形
 * - 传入 total 时左侧显示「共 N 条」，页码组靠右
 * 用法：放在表格容器底部的分页栏中，`<footer className="flex h-14 items-center gap-4 border-t border-line px-4">`
 */
export function Pager({ cur, pages, onGo, total, className = '' }: { cur: number; pages: number; onGo: (p: number) => void; total?: number; className?: string }) {
  const nums: (number | '…')[] = []
  for (let p = 1; p <= pages; p++) {
    if (pages <= 7 || p === 1 || p === pages || Math.abs(p - cur) <= 1) nums.push(p)
    else if (nums[nums.length - 1] !== '…') nums.push('…')
  }
  const sq = '!w-8 !px-0'
  return (
    <div className={`flex min-w-0 items-center gap-4 ${className}`}>
      {total != null && (
        <span className="text-[12px] whitespace-nowrap text-fg-3">
          共 <span className="num text-fg-2">{total}</span> 条
        </span>
      )}
      <nav aria-label="分页" className="ml-auto flex items-center gap-1">
        <Btn v="ghost" s="sm" className={sq} disabled={cur <= 1} aria-label="上一页" onClick={() => onGo(cur - 1)}>
          <ChevronLeft size={16} />
        </Btn>
        {nums.map((n, i) =>
          n === '…' ? (
            <span key={`e${i}`} className="grid w-8 place-items-center text-[12px] text-fg-3">
              …
            </span>
          ) : (
            <Btn key={n} v={n === cur ? 'primary' : 'ghost'} s="sm" className={`${sq} num`} aria-current={n === cur ? 'page' : undefined} onClick={() => onGo(n)}>
              {n}
            </Btn>
          ),
        )}
        <Btn v="ghost" s="sm" className={sq} disabled={cur >= pages} aria-label="下一页" onClick={() => onGo(cur + 1)}>
          <ChevronRight size={16} />
        </Btn>
      </nav>
    </div>
  )
}
