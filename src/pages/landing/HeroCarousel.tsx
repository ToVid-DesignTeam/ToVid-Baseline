import { useEffect, useRef, useState } from "react";
import { CAROUSEL_ITEMS } from "./data";
import { usePresence, useScreen } from "./hooks";

/** 文案切换过渡时长，对应令牌 --dur-enter（400ms） */
const TEXT_MS = 400;

/**
 * 当前视频的进度环：按视频时长线性填满。
 * 时长（视频元数据）中途更新时从当前进度继续走完新时长，与切换定时器同步结束。
 */
function ProgressRing({ duration }: { duration: number }) {
  const ref = useRef<SVGCircleElement>(null);
  const from = useRef(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const anim = el.animate(
      [{ strokeDashoffset: from.current }, { strokeDashoffset: 0 }],
      { duration: duration * 1000, easing: "linear", fill: "forwards" },
    );
    return () => {
      const at = Number.parseFloat(getComputedStyle(el).strokeDashoffset);
      if (Number.isFinite(at)) from.current = at;
      anim.cancel();
    };
  }, [duration]);
  return (
    <circle
      ref={ref}
      cx="16"
      cy="16"
      r="9"
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1}
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      transform="rotate(-90 16 16)"
      className="stroke-accent"
    />
  );
}

export default function HeroCarousel() {
  const { md } = useScreen();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [durations, setDurations] = useState<number[]>(
    CAROUSEL_ITEMS.map(() => 10),
  );
  // 文案先离场再入场：shownIndex 为正在展示的文案
  const [shownIndex, leaving] = usePresence(currentIndex, TEXT_MS);
  const shown = CAROUSEL_ITEMS[shownIndex];

  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx === currentIndex) {
        video.muted = true;
        const startPlayback = () => {
          try {
            video.currentTime = 0;
          } catch {
            /* ignore */
          }
          const p = video.play();
          if (p)
            p.catch(() => {
              /* silently ignore autoplay block */
            });
        };
        if (video.readyState >= 2) {
          startPlayback();
        } else {
          const onCanPlay = () => {
            video.removeEventListener("canplay", onCanPlay);
            if (videoRefs.current[idx] === video) startPlayback();
          };
          video.addEventListener("canplay", onCanPlay);
        }
      } else {
        video.pause();
      }
    });
  }, [currentIndex]);

  const goToNext = () =>
    setCurrentIndex((p) => (p + 1) % CAROUSEL_ITEMS.length);

  useEffect(() => {
    const ms = (durations[currentIndex] ?? 10) * 1000;
    const timer = window.setTimeout(goToNext, ms);
    return () => window.clearTimeout(timer);
  }, [currentIndex, durations]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-black">
      {/* 视频层 */}
      {CAROUSEL_ITEMS.map((item, index) => (
        <div
          key={item.id}
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ease-[var(--ease-in-out)] ${index === currentIndex ? "z-10 opacity-100" : "z-0 opacity-0"}`}
        >
          {/* 底部渐变遮罩：悬停指示器时加深 */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-linear-to-t to-transparent transition-all duration-700 ease-[var(--ease-in-out)] ${
              hoveredIndex !== null
                ? "h-[65%] from-black/90 via-black/40"
                : "h-1/2 from-black/80 via-black/20"
            }`}
          />
          <video
            ref={(el) => {
              videoRefs.current[index] = el;
            }}
            src={item.videoSrc}
            muted
            playsInline
            preload="auto"
            onEnded={goToNext}
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (dur && dur !== Infinity) {
                setDurations((prev) => {
                  const next = [...prev];
                  next[index] = dur;
                  return next;
                });
              }
            }}
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
          />
        </div>
      ))}

      {/* 左侧渐变遮罩 */}
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 z-15 bg-linear-to-r from-black/80 via-black/45 to-transparent ${md ? "w-[58%]" : "w-[70%]"}`}
      />

      {/* 当前片段标题与描述 */}
      <div
        className={`pointer-events-none absolute top-1/2 z-20 -translate-y-1/2 ${md ? "left-14 max-w-140" : "left-8 max-w-[80vw]"}`}
      >
        <div
          key={shown.id}
          className={`text-left transition-[opacity,translate] duration-[var(--dur-enter)] ease-[var(--ease-out)] starting:translate-y-4 starting:opacity-0 ${leaving ? "-translate-y-4 opacity-0" : ""}`}
        >
          <p
            className={`flex items-center gap-3 font-normal tracking-[0.15em] text-fg/70 ${md ? "text-[20px]" : "text-[16px]"}`}
          >
            <span className="num">
              {String(shownIndex + 1).padStart(2, "0")}
            </span>
            <span aria-hidden>-</span>
            <span>万象拓影</span>
          </p>
          <h2
            className={`text-fg ${md ? "t-hero mt-8" : "mt-6 text-[28px] leading-[1.15] font-bold tracking-tight"}`}
          >
            {shown.title}
          </h2>
          <p
            className={`leading-[1.8] font-normal text-fg/80 ${md ? "mt-4 max-w-125 text-[24px]" : "mt-3 max-w-105 text-[14px]"}`}
          >
            {shown.desc}
          </p>
          <span
            aria-hidden
            className={`block h-1 rounded-full bg-fg ${md ? "mt-10 w-11" : "mt-8 w-14"}`}
          />
        </div>
      </div>

      {/* 圆点 / 进度环指示器 */}
      <div
        className={`absolute bottom-12 z-20 flex flex-row gap-5 ${md ? "left-14" : "left-8"}`}
      >
        {CAROUSEL_ITEMS.map((item, index) => {
          const isActive = index === currentIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentIndex(index)}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              aria-label={`切换到第 ${index + 1} 个视频`}
              aria-current={isActive || undefined}
              className="group relative flex size-8 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/35"
            >
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                className="overflow-visible"
                aria-hidden
              >
                {isActive ? (
                  <>
                    <ProgressRing duration={durations[index]} />
                    <circle cx="16" cy="16" r="4" className="fill-accent" />
                  </>
                ) : (
                  <circle
                    cx="16"
                    cy="16"
                    r="4"
                    fill="none"
                    strokeWidth="2"
                    className="stroke-fg/70 transition-all duration-300 group-hover:stroke-fg"
                  />
                )}
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
