import { useEffect, useRef, useState, type CSSProperties } from 'react'

/**
 * 极光星云（Aurora Nebula）· 登录页全屏背景（品牌视频卡片与表单都悬浮其上）
 *
 * 自下而上（全部 pointer-events: none，点击穿透到表单）：
 *   1. 深空底：--canvas-bg
 *   2. 气体层 ×3（.nebula-gas-a/b/c，见 src/index.css）：a/b 为大范围色场，c 为两团边缘极虚、中心微亮的星云气团；
 *      background-position 关键帧缓慢流动 + opacity 呼吸，screen 混合（浅色主题 multiply）
 *   3. 极光（WebGL）：5 层由远及近交错的光带 —— 远层偏上、暗、窄、慢，近层偏下、亮、宽，近层按透明度部分遮挡远层；
 *      每层 = 下沿较清晰的光带本体 + 指数衰减的大范围羽化柔光（二维噪声调制，不规则弥散）；
 *      纱幕处叠加若隐若现的细柔竖向光柱（约 ±24%，隐约一丝光栅），宽度与亮度沿带身无规则起伏；紫 / 蓝交替成层、沿带身互相渐变；
 *      HDR 累加后指数色调映射：峰值压低为幽暗微光、色相饱和，背景只烘托不抢焦点；暗部归零（screen 下完全透明，不发灰）
 *   4. 星尘：细小星点随机散布，约三分之一做极缓慢的呼吸闪烁，少量亮星带柔光
 *   5. 光晕：指针处的柔和「手电筒」辉光（plus-lighter，不支持时退回 screen）
 *   6. 暗角 + 颗粒噪点（表单后方的暗区由登录页按表单位置叠加）
 *
 * 交互：只做「照亮」与「重心偏移」，没有扭曲 / 涡旋 / 涟漪。
 * 指针经 lerp 低通 + 临界阻尼弹簧（无回弹）得到质点；着色器在质点附近提亮极光，
 * 极光带整体朝质点方向缓慢倾斜、靠近质点的一段被轻轻「吸」过去；气体层只有很小的视差平移。
 *
 * 登录页固定深色主题（见 pages/login/index），这里只有深色样式；颜色在运行时读取深色主题令牌（--accent / --blue / --violet / --pink / --aurora-opacity）。
 * 降级：减少动态效果、省流量、低端设备或实测 < 24fps 时停止动画，保留一帧静态画面；
 * WebGL 不可用 / 上下文丢失时改用 SVG feTurbulence 静态横向光纹。
 */

/** 极光层渲染分辨率（相对 CSS 像素）；画面全是低频柔光，半分辨率放大无可见损失 */
const RES = 0.5
/** 气体层最大视差平移（px）与各层深度 */
const GAS_SHIFT = 10
const GAS_DEPTH = [0.4, -0.3, 0.8]
/** 极光飘动速率（着色器时间倍率） */
const FLOW = 2

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}`

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uAct;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uC4;
uniform float uGain;

float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x),u.y);}
// 仅 3 阶、衰减更快：只保留大尺度弯折，去掉烟雾般的细碎高频
float fbm(vec2 p){float v=0.0;float a=0.6;for(int i=0;i<3;i++){v+=a*noise(p);p=p*1.9+vec2(3.1,7.7);a*=0.4;}return v/0.936;}

void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  float asp=uRes.x/uRes.y;
  vec2 p=vec2((uv.x-0.5)*asp,uv.y-0.5);
  vec2 m=vec2((uMouse.x-0.5)*asp,uMouse.y-0.5);
  float t=uTime;

  // 整体倾斜约 -20°，指针左右移动时以很小的角度向其倾斜（光线重力）
  float tilt=-0.36+m.x*0.1*uAct+0.03*sin(t*0.05);
  float cs=cos(tilt);float sn=sin(tilt);
  mat2 rot=mat2(cs,sn,-sn,cs);
  vec2 r0=rot*p;
  vec2 rm=rot*m;

  // 帘幕光柱：屏幕空间近似竖直的细柔条纹（横向中频、纵向极低频），适度提对比，隐约可见一丝光栅
  float rx=p.x+p.y*0.16;
  float ray=noise(vec2(rx*22.0+t*0.08,p.y*0.9-t*0.04))*0.65+noise(vec2(rx*40.0-t*0.05,p.y*1.4+t*0.03))*0.35;
  ray=smoothstep(0.18,0.85,ray);

  // 5 层光带由远及近：远层偏上、更窄更暗更慢、视差更小；近层偏下、更宽更亮。
  // 近层以透明度部分遮挡远层（acc 先按近层不透明度衰减再叠加），产生前后交错的体积感
  vec3 acc=vec3(0.0);
  for(int i=0;i<5;i++){
    float fi=float(i);
    float z=fi*0.25;
    float ph=fi*1.93+0.7;
    float sc=0.7+0.5*z;
    float spd=0.5+0.7*z;
    vec2 r=r0-rm*uAct*0.03*z;

    // 中心线：低频弯折 + 缓慢摆动；靠近指针的一段被轻轻拉向指针（近层更明显）
    float bend=fbm(vec2(r.x*0.6/sc+ph+t*0.016*spd,fi*3.1+t*0.01))-0.5;
    float cy=0.28-z*0.5+bend*0.34*sc+0.05*sin(r.x*1.1/sc+t*0.05*spd+ph);
    float pull=exp(-(r.x-rm.x)*(r.x-rm.x)/0.25)*uAct;
    cy+=(rm.y-cy)*pull*0.1*z;
    float dy=r.y-cy;

    // 宽度沿带身无规则变化，打破均匀的丝带边缘
    float w=(0.045+0.05*z)*(0.5+noise(vec2(r.x*1.3/sc-t*0.03*spd+ph*2.0,fi*1.7)));
    // 光带本体：下沿相对清晰，上沿拖出长纱幕
    float core=exp(-dy*dy/(w*w*(dy<0.0?0.45:5.5)));
    // 大范围羽化：指数衰减的宽柔光，再用二维低频噪声调制，向四周不规则弥散
    float haze=noise(r*vec2(0.9,2.4)/sc+vec2(t*0.02*spd,ph*3.0));
    float glow=exp(-abs(dy)/(w*5.0+0.1))*(0.25+0.75*haze);
    // 光柱：纱幕处约 ±24% 的明暗起伏，下沿约 ±9%，保持连贯
    float veil=smoothstep(0.0,w*3.0,dy);
    float rays=mix(1.0,0.65+0.7*ray,0.25+0.45*veil);
    // 沿带身的明暗起伏与两端渐隐
    float fold=0.3+0.7*smoothstep(0.15,0.85,noise(vec2(r.x*1.1/sc-t*0.03*spd+ph*3.0,fi*2.3)));
    float ends=smoothstep(-1.35,-0.4,r.x)*(1.0-smoothstep(0.45,1.3,r.x+fi*0.06));
    float amp=mix(0.22,0.78,z*z)*fold*ends;

    // 色彩交织：紫 / 蓝交替成层，沿带身再向另一色渐变；远层纱幕带一点粉，整体略带主色
    bool even=mod(fi,2.0)<0.5;
    vec3 c=mix(even?uC3:uC2,even?uC2:uC3,smoothstep(0.3,0.8,noise(vec2(r.x*0.7+ph,t*0.02+fi))));
    c=mix(c,uC1,0.22);
    c=mix(c,uC4,veil*0.3*(1.0-z));

    float a=clamp((core+glow*0.3)*amp,0.0,1.0);
    acc=acc*(1.0-a*0.35)+c*(core*rays+glow*0.45)*amp;
  }

  // 极淡的星云底色：极低频、阈值高，只在少数区域出现，避免整体发雾
  float neb=fbm(p*0.8+vec2(t*0.01,-t*0.007)+4.0);
  acc+=mix(uC3,uC2,neb)*smoothstep(0.55,0.9,neb)*0.14;

  // 手电筒式照亮：指针附近的极光被提亮，不改变形状
  vec2 dm=p-m;
  acc*=1.0+0.55*exp(-dot(dm,dm)/0.06)*uAct;

  // HDR → 指数色调映射：保持色相饱和，峰值压低成幽暗的微光，核心只轻微泛白
  float mx=max(max(acc.r,acc.g),acc.b)+0.0001;
  vec3 hue=acc/mx;
  hue*=hue*0.35+0.65;
  float I=1.0-exp(-mx*uGain*2.0);

  vec3 col=mix(hue*I,vec3(I),I*I*I*0.15);
  col+=(hash(gl_FragCoord.xy+fract(t))-0.5)/255.0;
  gl_FragColor=vec4(col,1.0);
}`

type Palette = { c: number[][]; gain: number }

/** 读取主题令牌为 0–1 RGB：借 1×1 画布让浏览器解析任意 CSS 颜色写法 */
function readPalette(el: HTMLElement): Palette {
  const cs = getComputedStyle(el)
  const cv = document.createElement('canvas')
  cv.width = cv.height = 1
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  const token = (name: string) => {
    if (!ctx) return [0.5, 0.4, 1]
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = cs.getPropertyValue(name).trim() || 'white'
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return [r / 255, g / 255, b / 255]
  }
  const aurora = parseFloat(cs.getPropertyValue('--aurora-opacity')) || 0.5
  return { c: [token('--accent'), token('--blue'), token('--violet'), token('--pink')], gain: aurora * 0.75 }
}

function createRenderer(cv: HTMLCanvasElement) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false })
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const prog = gl.createProgram()!
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  // 单个覆盖全屏的三角形
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'a')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const u = (n: string) => gl.getUniformLocation(prog, n)
  const U = { res: u('uRes'), time: u('uTime'), mouse: u('uMouse'), act: u('uAct'), c: [u('uC1'), u('uC2'), u('uC3'), u('uC4')], gain: u('uGain') }

  return {
    gl,
    resize(w: number, h: number) {
      cv.width = Math.max(1, Math.round(w * RES))
      cv.height = Math.max(1, Math.round(h * RES))
      gl.viewport(0, 0, cv.width, cv.height)
    },
    palette(p: Palette) {
      p.c.forEach((c, i) => gl.uniform3f(U.c[i], c[0], c[1], c[2]))
      gl.uniform1f(U.gain, p.gain)
    },
    draw(s: { t: number; mx: number; my: number; act: number }) {
      gl.uniform2f(U.res, cv.width, cv.height)
      gl.uniform1f(U.time, s.t)
      gl.uniform2f(U.mouse, s.mx, 1 - s.my)
      gl.uniform1f(U.act, s.act)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteProgram(prog)
      gl.deleteBuffer(buf)
    },
  }
}

/** 星尘：固定种子伪随机，保证每次渲染位置一致；约三分之一（含全部亮星）做 7–15s 的极缓慢呼吸，其余静止 */
const STARS = (() => {
  let s = 11
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  return Array.from({ length: 96 }, (_, i) => {
    const bright = i < 6
    const breathe = bright || r() < 0.32
    return { x: r() * 100, y: r() * 100, size: bright ? 2 : r() < 0.78 ? 1 : 1.5, o: bright ? 0.7 + r() * 0.2 : 0.1 + r() * 0.38, d: 7 + r() * 8, delay: -r() * 15, bright, breathe }
  })
})()

/** 颗粒噪点：灰度 fractalNoise，160px 无缝平铺 */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
/** WebGL 不可用时的静态光纹：各向异性低频 turbulence（横向拉长）转为灰度亮度，近似丝带走向 */
const CLOUDS =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='900'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.0016 0.006' numOctaves='2' seed='4'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='gamma' exponent='2.4'/%3E%3CfeFuncG type='gamma' exponent='2.4'/%3E%3CfeFuncB type='gamma' exponent='2.4'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E\")"

function prefersStatic() {
  if (typeof window === 'undefined') return true
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!nav.connection?.saveData ||
    (nav.hardwareConcurrency ?? 8) <= 2 ||
    (nav.deviceMemory ?? 8) <= 2
  )
}

export function NebulaBackdrop() {
  const [still, setStill] = useState(prefersStatic)
  const [glOk, setGlOk] = useState(true)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const gasEls = useRef<(HTMLDivElement | null)[]>([])
  const starsEl = useRef<HTMLDivElement>(null)
  const haloEl = useRef<HTMLDivElement>(null)

  // 「减少动态效果」设置变化时实时切换
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setStill(prefersStatic())
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    const el = root.current
    const host = el?.parentElement
    if (!el || !host) return

    const R = glOk && canvas.current ? createRenderer(canvas.current) : null
    if (glOk && !R) return setGlOk(false)

    // 指针：目标（0–1，相对容器）→ lerp 平滑 → 临界阻尼弹簧驱动的质点（m，不回弹）；act 为在场程度
    const ptr = { tx: 0.5, ty: 0.5, lx: 0.5, ly: 0.5, mx: 0.5, my: 0.5, vx: 0, vy: 0, inside: false, act: 0 }
    let t = 0
    let W = el.clientWidth
    let H = el.clientHeight

    const draw = () => R?.draw({ t, mx: ptr.mx, my: ptr.my, act: ptr.act })
    if (R) {
      R.resize(W, H)
      R.palette(readPalette(el))
      draw()
    }
    const ro = new ResizeObserver(() => {
      W = el.clientWidth
      H = el.clientHeight
      R?.resize(W, H)
      if (still) draw()
    })
    ro.observe(el)

    const lost = (e: Event) => (e.preventDefault(), setGlOk(false))
    canvas.current?.addEventListener('webglcontextlost', lost)

    const cleanup = () => {
      ro.disconnect()
      canvas.current?.removeEventListener('webglcontextlost', lost)
      R?.dispose()
    }
    if (still) return cleanup

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      ptr.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / W))
      ptr.ty = Math.min(1, Math.max(0, (e.clientY - r.top) / H))
      ptr.inside = true
    }
    // 离开后质点缓缓回到中心，光晕与重心偏移随在场程度淡出
    const leave = () => ((ptr.inside = false), (ptr.tx = 0.5), (ptr.ty = 0.5))
    host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerleave', leave)

    let raf = 0
    let prev = performance.now()
    // 运行时性能守护：累计 4 秒有效帧，平均帧耗时 > 42ms（< 24fps）才降级为静态。
    // 超过 250ms 的间隔视为标签页切到后台 / 暂停，不计入，避免误判。
    let probeT = 0
    let probeN = 0
    const K = 5
    const C = 2 * Math.sqrt(K)

    const frame = (now: number) => {
      const raw = Math.max((now - prev) / 1000, 0)
      prev = now
      const dt = Math.min(raw, 1 / 30)
      t += dt * FLOW
      if (probeT < 4 && raw < 0.25) {
        probeT += raw
        probeN++
        if (probeT >= 4 && probeT / probeN > 1 / 24) return setStill(true)
      }

      // 1) lerp 低通：帧率无关的指数平滑
      const a = 1 - Math.exp(-dt * 1.4)
      ptr.lx += (ptr.tx - ptr.lx) * a
      ptr.ly += (ptr.ty - ptr.ly) * a
      // 2) 临界阻尼弹簧（ζ = 1）：平滑跟随、停下时不回弹
      ptr.vx += (K * (ptr.lx - ptr.mx) - C * ptr.vx) * dt
      ptr.vy += (K * (ptr.ly - ptr.my) - C * ptr.vy) * dt
      ptr.mx += ptr.vx * dt
      ptr.my += ptr.vy * dt
      ptr.act += ((ptr.inside ? 1 : 0) - ptr.act) * (1 - Math.exp(-dt * 1.2))

      // 3) 气体层与星尘：仅做很小的视差平移，不再拉伸 / 形变
      const ox = (ptr.mx - 0.5) * 2
      const oy = (ptr.my - 0.5) * 2
      GAS_DEPTH.forEach((depth, i) => {
        const node = gasEls.current[i]
        if (node) node.style.transform = `translate3d(${ox * GAS_SHIFT * depth}px, ${oy * GAS_SHIFT * depth}px, 0)`
      })
      if (starsEl.current) starsEl.current.style.transform = `translate3d(${-ox * 4}px, ${-oy * 4}px, 0)`
      // 4) 光晕：跟随质点的柔和辉光
      const halo = haloEl.current
      if (halo) {
        halo.style.setProperty('--hx', `${ptr.mx * 100}%`)
        halo.style.setProperty('--hy', `${ptr.my * 100}%`)
        halo.style.opacity = String(ptr.act)
      }
      // 5) 极光带
      draw()

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      gasEls.current.forEach((n) => n && (n.style.transform = ''))
      if (haloEl.current) haloEl.current.style.opacity = '0'
      cleanup()
    }
  }, [still, glOk])

  return (
    <div ref={root} aria-hidden className={`pointer-events-none absolute inset-0 isolate overflow-hidden bg-[var(--canvas-bg)] ${still ? 'nebula-still' : ''}`}>
      {/* 2 · 气体层：a/b 色场 + c 星云气团；background-position 流动 + 呼吸（src/index.css） */}
      {['nebula-gas-a', 'nebula-gas-b', 'nebula-gas-c'].map((c, i) => (
        <div key={c} ref={(n) => void (gasEls.current[i] = n)} className={`nebula-gas ${c}`} />
      ))}

      {/* 3 · 极光带：WebGL 倾斜丝带；不可用时退回静态 SVG 横向光纹 */}
      {glOk ? (
        <canvas ref={canvas} className="absolute inset-0 size-full will-change-transform" style={{ mixBlendMode: 'screen', transform: 'translateZ(0)' }} />
      ) : (
        <div className="absolute inset-0" style={{ backgroundImage: CLOUDS, backgroundSize: 'cover', mixBlendMode: 'screen', opacity: 0.16, transform: 'translateZ(0)' }} />
      )}

      {/* 4 · 星尘：部分星点极缓慢呼吸；亮星带一圈柔光 */}
      {(
        <div ref={starsEl} className="absolute -inset-3 will-change-transform">
          {STARS.map((s, i) => (
            <span
              key={i}
              className={`absolute rounded-full ${s.breathe ? 'nebula-star' : ''}`}
              style={
                {
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  width: s.bright ? 8 : s.size,
                  height: s.bright ? 8 : s.size,
                  marginLeft: s.bright ? -3 : 0,
                  marginTop: s.bright ? -3 : 0,
                  background: s.bright ? 'radial-gradient(circle, var(--fg) 0%, var(--fg) 14%, color-mix(in srgb, var(--accent-hover) 45%, transparent) 30%, transparent 70%)' : 'var(--fg)',
                  opacity: s.o,
                  '--o': s.o,
                  '--d': `${s.d}s`,
                  '--delay': `${s.delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 5 · 光晕跟随：像手电筒一样温柔地照亮背景 */}
      {!still && <div ref={haloEl} className="nebula-halo absolute inset-0" style={{ opacity: 0 }} />}

      {/* 6 · 暗角：四周压暗（表单后方的暗区由页面按表单位置自行叠加） */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 85% 80% at 50% 50%, transparent 40%, color-mix(in srgb, var(--canvas-bg) 85%, transparent) 100%)' }} />
      {/* 颗粒噪点：静态纹理，独立合成层 */}
      <div className="absolute inset-0 will-change-transform" style={{ backgroundImage: GRAIN, backgroundSize: '160px 160px', opacity: 0.045, transform: 'translateZ(0)' }} />
    </div>
  )
}
