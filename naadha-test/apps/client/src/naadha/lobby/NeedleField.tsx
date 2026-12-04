"use client";
import { useThemeStore } from "@/theme/store";
import { useEffect, useRef } from "react";

/** Decorative field of vertical needles that ripple like a signal. Calm when motion is reduced. */
export function NeedleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useThemeStore((s) => s.reduceMotion);
  const key = useThemeStore((s) => `${s.presetId}${s.accent}${s.bg}`);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue("--nd-accent").trim();
    const dim = css.getPropertyValue("--nd-text-faint").trim();
    let raf = 0;
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const r = c.getBoundingClientRect();
      c.width = r.width * dpr;
      c.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const draw = (t: number) => {
      const w = c.clientWidth,
        h = c.clientHeight,
        n = Math.floor(w / 10);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < n; i++) {
        const x = i * 10 + 5;
        const k = i / n;
        const wave =
          Math.sin(k * 9 + t / 900) * 0.5 + Math.sin(k * 23 - t / 600) * 0.3 + Math.sin(k * 4 + t / 1700) * 0.4;
        const env = Math.sin(Math.PI * k) ** 1.4;
        const amp = (0.08 + Math.abs(wave) * 0.42) * env * h * 0.5;
        ctx.strokeStyle = Math.abs(wave) > 0.62 ? accent : dim;
        ctx.globalAlpha = Math.abs(wave) > 0.62 ? 0.95 : 0.45;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, h / 2 - amp);
        ctx.lineTo(x, h / 2 + amp);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [reduce, key]);

  return <canvas ref={ref} className="absolute inset-0 size-full" aria-hidden />;
}
