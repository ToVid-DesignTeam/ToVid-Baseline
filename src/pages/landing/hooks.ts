import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { setTheme, type Theme } from "@/app/theme";

/** 视口档位：落地页是全屏页（不在 GridLayout 内），按窗口宽度分档代替视口断点类，档位沿用原页面的 640/768/1024/1280/1536/1920 */
export interface Screen {
  sm: boolean;
  md: boolean;
  lg: boolean;
  xl: boolean;
  xxl: boolean;
  fhd: boolean;
}

const measure = (w: number): Screen => ({
  sm: w >= 640,
  md: w >= 768,
  lg: w >= 1024,
  xl: w >= 1280,
  xxl: w >= 1536,
  fhd: w >= 1920,
});
const sameScreen = (a: Screen, b: Screen) =>
  (Object.keys(a) as (keyof Screen)[]).every((k) => a[k] === b[k]);

export function useScreen(): Screen {
  const [screen, setScreen] = useState(() => measure(window.innerWidth));
  useEffect(() => {
    const on = () =>
      setScreen((prev) => {
        const next = measure(window.innerWidth);
        return sameScreen(prev, next) ? prev : next;
      });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return screen;
}

/** 落地页按深色设计：浏览期间锁定深色主题，离开时恢复；首帧绘制前生效，避免浅色闪烁 */
export function useDarkOnly() {
  const prev = useRef<Theme>(
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );
  useLayoutEffect(() => {
    const keep = prev.current;
    setTheme("dark");
    return () => setTheme(keep);
  }, []);
}

/**
 * 替代 AnimatePresence mode="wait"：value 变化后先保留旧内容 ms 毫秒（leaving=true，播放离场过渡），
 * 再切换为新内容；新内容以新的 key 挂载，由 Tailwind starting: 变体完成入场过渡。
 */
export function usePresence<T>(value: T, ms: number) {
  const [shown, setShown] = useState(value);
  const leaving = !Object.is(value, shown);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setShown(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, leaving, ms]);
  return [shown, leaving] as const;
}

/** 替代 whileInView（once: false）：元素可见比例达到 amount 时为 true，离开后复位，可反复触发 */
export function useInView<T extends Element>(amount: number) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= amount),
      { threshold: [0, amount] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [amount]);
  return [ref, inView] as const;
}

/** 无限往复的轻微下移 + 明暗呼吸（1.6s，ease-in-out），原生 Web Animations API 实现 */
export function useBob<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const anim = ref.current?.animate(
      [
        { transform: "translateY(0)", opacity: 0.4, easing: "ease-in-out" },
        { transform: "translateY(5px)", opacity: 1, easing: "ease-in-out" },
        { transform: "translateY(0)", opacity: 0.4 },
      ],
      { duration: 1600, iterations: Infinity },
    );
    return () => anim?.cancel();
  }, []);
  return ref;
}
