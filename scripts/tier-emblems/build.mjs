// 生成会员等级徽章 SVG：node scripts/tier-emblems/build.mjs
// 读取 art.tsx 源稿，按 5 个等级 × 4 档尺寸输出到 src/assets/tier-emblems/{slug}-{size}.svg
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const out = join(root, 'src/assets/tier-emblems')
const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] } })
try {
  const { TierEmblemArt, SLUGS, SIZES } = await server.ssrLoadModule('/scripts/tier-emblems/art.tsx')
  mkdirSync(out, { recursive: true })
  SLUGS.forEach((slug, level) =>
    SIZES.forEach((size) => {
      const svg = renderToStaticMarkup(createElement(TierEmblemArt, { level, size }))
      writeFileSync(join(out, `${slug}-${size}.svg`), `${svg}\n`)
    }),
  )
  console.log(`已生成 ${SLUGS.length * SIZES.length} 个 SVG → ${out}`)
} finally {
  await server.close()
}
