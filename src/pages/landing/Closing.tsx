import { ArrowRight, Btn, WxLogoMarkLight, toast } from "@/aurora-kit"
import { navigate } from "@/app/router"
import { GLASS_BTN, useFrame } from "./CoreFeatures"
import Reveal from "./Reveal"
import { FOOTER_PRODUCT, FOOTER_RESOURCES, type FooterLink } from "./data"
import { useScreen } from "./hooks"

/** 收尾：居中 CTA + 四列页脚 */
export default function Closing() {
  const { md, lg, xl } = useScreen()
  return (
    <>
      <section
        aria-labelledby="lp-cta-title"
        className={`relative snap-center px-6 ${lg ? "py-40" : "py-28"}`}
      >
        <Reveal className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <StarGlyph />
          <h2
            id="lp-cta-title"
            className={`mt-10 bg-linear-to-br from-fg from-35% to-accent-hover bg-clip-text pb-2 font-black tracking-[-0.04em] text-transparent leading-[1.1] ${
              xl
                ? "text-[72px]"
                : lg
                  ? "text-[60px]"
                  : md
                    ? "text-[44px]"
                    : "text-[32px]"
            }`}
          >
            逆向一切爆款，{!md && <br />}正向一切可能
          </h2>
          <p
            className={`mt-6 max-w-xl leading-[1.6] text-fg-2 ${
              lg ? "text-[18px]" : "text-[16px]"
            }`}
          >
            从拆解爆款到一键复刻，从产品卖点到最终成片，拓影为电商创作者提供端到端的
            AI 视频生产力。
          </p>
          <Btn
            v="outline"
            s="lg"
            onClick={() => navigate("login")}
            className={`mt-12 ${GLASS_BTN} !border-accent/40 bg-accent/15 hover:!border-accent/60 hover:!bg-accent/25 hover:shadow-[var(--shadow-glow)]`}
          >
            免费开始创作
            <ArrowRight size={16} />
          </Btn>
        </Reveal>
      </section>
      <SiteFooter />
    </>
  )
}

/** 极简星芒：四角星 + 一颗小星，微弱紫色辉光 */
function StarGlyph() {
  const star =
    "M12 0 C12.8 7.2 16.8 11.2 24 12 C16.8 12.8 12.8 16.8 12 24 C11.2 16.8 7.2 12.8 0 12 C7.2 11.2 11.2 7.2 12 0Z"
  return (
    <span aria-hidden className="relative block size-12">
      <span className="absolute inset-1 rounded-full bg-accent/40 blur-xl" />
      <svg viewBox="0 0 24 24" className="relative size-full fill-fg">
        <path d={star} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute -top-1 -right-3 size-3.5 fill-accent-hover opacity-80"
      >
        <path d={star} />
      </svg>
    </span>
  )
}

const YEAR = new Date().getFullYear()

/** 页脚：顶部 1px 分割线 + 四列左对齐（品牌 / 产品功能 / 资源与帮助 / 联系客服） */
function SiteFooter() {
  const { sm, md } = useScreen()
  const frame = useFrame()
  const cols = md
    ? "grid-cols-[1.5fr_1fr_1fr_auto]"
    : sm
      ? "grid-cols-2"
      : "grid-cols-1"
  return (
    <footer className="relative">
      <div className={frame}>
        <div
          className={`grid gap-x-12 gap-y-12 border-t border-white/10 text-left ${cols} ${
            md ? "pt-16 pb-20" : "pt-12 pb-16"
          }`}
        >
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2.5">
              <WxLogoMarkLight size={28} />
              <span className="text-[17px] font-bold tracking-wide text-fg">
                ToVid 拓影
              </span>
            </div>
            <p className="mt-4 max-w-60 text-[13px] leading-[1.6] text-fg-2">
              AI 电商视频创作平台，让每一条好内容都被看见。
            </p>
            <p className="mt-auto pt-8 text-[12px] text-fg-3">
              © {YEAR} 万象拓影 ToVid. 保留所有权利。
            </p>
          </div>

          <LinkColumn title="产品功能" links={FOOTER_PRODUCT} />
          <LinkColumn title="资源与帮助" links={FOOTER_RESOURCES} />

          <div className="flex flex-col items-start">
            <h3 className="text-[13px] font-semibold text-fg">联系客服</h3>
            <div className="mt-5 rounded-md bg-white p-2 shadow-[var(--shadow-2)]">
              <QrPlaceholder />
            </div>
            <span className="mt-3 text-[13px] font-medium text-fg">
              扫码联系专属客服
            </span>
            <span className="mt-1 text-[12px] text-fg-3">
              获取企业版报价与专属定制方案
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}

function LinkColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <nav aria-label={title} className="flex flex-col items-start">
      <h3 className="text-[13px] font-semibold text-fg">{title}</h3>
      <ul className="mt-5 flex flex-col gap-3">
        {links.map((l) => (
          <li key={l.label}>
            <Btn
              v="ghost"
              s="sm"
              onClick={() =>
                l.route
                  ? navigate(l.route)
                  : toast.info(`${l.label}即将上线，敬请期待`)
              }
              className="!h-auto !rounded-xs !px-0 !py-0.5 !text-[13px] !font-normal text-fg-2 transition-colors hover:!bg-transparent hover:!text-white"
            >
              {l.label}
            </Btn>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** 二维码占位（替换为正式企业微信二维码图片）：白底黑码以便扫描，不随主题变化 */
const QR_N = 21
const QR_CELLS = Array.from({ length: QR_N * QR_N }, (_, i) => {
  const x = i % QR_N
  const y = Math.floor(i / QR_N)
  const finder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)
  return !finder && (x * 7 + y * 13 + x * y) % 3 === 0 ? [x, y] : null
}).filter((c): c is number[] => c !== null)

function QrPlaceholder() {
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" className="fill-black" />
      <rect x={x + 1} y={y + 1} width="5" height="5" className="fill-white" />
      <rect x={x + 2} y={y + 2} width="3" height="3" className="fill-black" />
    </g>
  )
  return (
    <svg
      role="img"
      aria-label="企业微信客服二维码（占位）"
      viewBox={`0 0 ${QR_N} ${QR_N}`}
      shapeRendering="crispEdges"
      className="block size-22"
    >
      {finder(0, 0)}
      {finder(QR_N - 7, 0)}
      {finder(0, QR_N - 7)}
      {QR_CELLS.map(([x, y]) => (
        <rect
          key={`${x}.${y}`}
          x={x}
          y={y}
          width="1"
          height="1"
          className="fill-black"
        />
      ))}
    </svg>
  )
}
