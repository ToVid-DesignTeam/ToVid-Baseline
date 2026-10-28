// Aurora Kit 规范自检：扫描 src/（不含 aurora-kit）中的违规写法。
// 用法：node src/aurora-kit/guidelines/scripts/check.mjs   有违规时退出码为 1。
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.cwd()
const src = join(root, 'src')
const rules = [
  [/#[0-9a-fA-F]{3,8}\b(?![\w-])/, '硬编码色值，请改用令牌类'],
  [/\brgba?\(|\bhsla?\(/, '硬编码颜色函数，请改用令牌类'],
  [/(?<![\w-])(sm|md|lg|xl|2xl):[a-z-]/, 'Tailwind 视口断点类，请改用 24 列栅格 / useCompact()'],
  [/shadow-\[(?!var\()/, '任意阴影值，请用 shadow-[var(--shadow-*)]'],
  [/rounded-\[/, '任意圆角，请用 rounded-xs/sm/md/lg/xl/full'],
  [/aurora-kit\/ds\//, '深层引用 ds/*，请从 @/aurora-kit 导入'],
  [/from ['"](lucide-react|@mui|antd|@radix-ui|react-hot-toast|sonner)/, '引入了外部 UI / 图标库'],
  [/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, '界面中使用了 emoji'],
  [
    /(?<![\w-])(product|character|human|scene|background|prop|voice|narration|copy|商品|人物|数字人|道具|场景|背景|文案|口播|旁白)['"]?\s*:\s*['"](?:[\w/-]+\s+)*(?:text-|bg-|border-)?(pink|blue|success|warning|violet|accent|danger|info)\b/,
    '元素分类颜色请取 ELEMENT_TONE（商品 pink · 人物 blue · 场景 success · 道具 warning · 文案 violet）',
  ],
  [/tone=["'](pink|blue|success|warning|violet|accent|danger)["'][^>]*>\s*\{?(EL_NAME|TYPE_NAME|['"]?(商品|人物|数字人|道具|场景|背景|文案|口播|旁白)\b)/, '元素分类标签色调请取 ELEMENT_TONE'],
]
const out = []
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n)
    if (p.startsWith(join(src, 'aurora-kit'))) continue
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(tsx?|jsx?|css)$/.test(n))
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line) || /@import/.test(line)) return
        for (const [re, msg] of rules) if (re.test(line)) out.push(`${relative(root, p)}:${i + 1}  ${msg}\n    ${line.trim().slice(0, 120)}`)
      })
  }
}
walk(src)
const css = readFileSync(join(src, 'index.css'), 'utf8')
if (!css.includes("@import 'tailwindcss'") && !css.includes('@import "tailwindcss"')) out.push('src/index.css 缺少 @import \'tailwindcss\';')
if (!css.includes('aurora-kit/guidelines/styles.css')) out.push("src/index.css 缺少 @import './aurora-kit/guidelines/styles.css';")
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const allowed = new Set(['react', 'react-dom'])
for (const d of Object.keys(pkg.dependencies || {})) if (!allowed.has(d)) out.push(`package.json 新增了运行时依赖：${d}`)
if (out.length) { console.log(`Aurora Kit 自检：发现 ${out.length} 处违规\n\n` + out.join('\n')); process.exit(1) }
console.log('Aurora Kit 自检：通过')
