"use client";
import { audioContextManager } from "@/lib/audioContextManager";
import { cn } from "@/lib/utils";
import { useGlobalStore } from "@/store/global";
import { useThemeStore } from "@/theme/store";
import { useEffect, useRef } from "react";

const BANDS = 64;

/**
 * Spectrum made of thin vertical needles with falling peak caps.
 * It reads the live audio through a silent analyser tap, so it never affects sound.
 * With reduced motion it draws one calm static frame.
 */
/** `playing` / `started` override the room state, so the same spectrum can show solo playback. */
export function Visualizer({
  className,
  playing,
  started,
}: {
  className?: string;
  playing?: boolean;
  started?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const roomPlaying = useGlobalStore((s) => s.isPlaying);
  const roomStarted = useGlobalStore((s) => s.hasUserStartedSystem);
  const isPlaying = playing ?? roomPlaying;
  const hasStarted = started ?? roomStarted;
  const reduce = useThemeStore((s) => s.reduceMotion);
  const accent = useThemeStore((s) => `${s.presetId}|${s.accent}|${s.bg}`);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const css = getComputedStyle(document.documentElement);
    const accentColor = css.getPropertyValue("--nd-accent").trim() || "#c8f169";
    const dimColor = css.getPropertyValue("--nd-text-faint").trim() || "#666";

    let raf = 0;
    let analyser: AnalyserNode | null = null;
    let data: Uint8Array<ArrayBuffer> | null = null;
    const levels = new Float32Array(BANDS);
    const peaks = new Float32Array(BANDS);

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    if (hasStarted) {
      try {
        analyser = audioContextManager.getAnalyser();
        data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      } catch {
        analyser = null;
      }
    }

    const draw = (t: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const live = isPlaying && analyser && data && !reduce;
      if (live && analyser && data) {
        analyser.getByteFrequencyData(data);
        // Log-ish mapping so bass doesn't swallow the picture
        for (let i = 0; i < BANDS; i++) {
          const lo = Math.floor(Math.pow(i / BANDS, 1.7) * data.length * 0.8);
          const hi = Math.max(lo + 1, Math.floor(Math.pow((i + 1) / BANDS, 1.7) * data.length * 0.8));
          let sum = 0;
          for (let k = lo; k < hi; k++) sum += data[k];
          const v = sum / (hi - lo) / 255;
          levels[i] += (v - levels[i]) * 0.45;
        }
      } else {
        for (let i = 0; i < BANDS; i++) {
          const idle = reduce ? 0.06 : 0.05 + 0.03 * Math.sin(t / 900 + i * 0.5);
          levels[i] += (idle - levels[i]) * 0.1;
        }
      }

      const gap = w / BANDS;
      const mid = h / 2;
      for (let i = 0; i < BANDS; i++) {
        const x = Math.round(i * gap + gap / 2) + 0.5;
        const amp = Math.max(0.02, levels[i]) * (h * 0.46);
        peaks[i] = Math.max(peaks[i] - 0.004 * h * 0.01, levels[i]);
        ctx.strokeStyle = live ? accentColor : dimColor;
        ctx.globalAlpha = live ? 0.35 + levels[i] * 0.65 : 0.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, mid - amp);
        ctx.lineTo(x, mid + amp);
        ctx.stroke();
        if (live) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = accentColor;
          const py = peaks[i] * (h * 0.46) + 3;
          ctx.fillRect(x - 1, mid - py - 1.5, 2, 1.5);
          ctx.fillRect(x - 1, mid + py, 2, 1.5);
        }
      }
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [isPlaying, hasStarted, reduce, accent]);

  return <canvas ref={ref} className={cn("block h-full w-full", className)} aria-hidden />;
}
