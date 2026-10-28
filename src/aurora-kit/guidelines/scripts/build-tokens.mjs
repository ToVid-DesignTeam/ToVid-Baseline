// 从 styles.css 提取令牌生成 tokens.json（styles.css 为唯一来源；修改令牌后运行：node src/aurora-kit/guidelines/scripts/build-tokens.mjs）
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const css = readFileSync(join(root, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const block = (re) => {
  const out = {}
  for (const m of css.matchAll(re)) for (const d of m[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) out[d[1]] = d[2].trim()
  return out
}
const tokens = {
  $description: 'Aurora UI 设计令牌（由 styles.css 生成，请勿手改）',
  dark: block(/:root,\s*\[data-theme='dark'\]\s*\{([^}]*)\}/g),
  light: block(/\[data-theme='light'\]\s*\{([^}]*)\}/g),
  theme: block(/@theme inline\s*\{([^}]*)\}/g),
  scale: block(/(?<![\w,]\s*):root\s*\{([^}]*)\}/g),
}
writeFileSync(join(root, 'tokens.json'), JSON.stringify(tokens, null, 2) + '\n')
console.log('tokens.json:', Object.fromEntries(Object.entries(tokens).filter(([k]) => k[0] !== '$').map(([k, v]) => [k, Object.keys(v).length])))
