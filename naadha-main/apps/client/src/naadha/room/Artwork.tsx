"use client";
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import { hashString, mulberry32 } from "./track";

/**
 * Generated cover art. Tracks here are raw audio files with no cover image,
 * so each one gets its own stable pattern: arcs and lines seeded by the title.
 * It uses the active accent, so it follows the theme.
 */
export function Artwork({ seed, className, playing }: { seed: string; className?: string; playing?: boolean }) {
  const shapes = useMemo(() => {
    const rnd = mulberry32(hashString(seed || "naadha"));
    const cx = 20 + rnd() * 60;
    const cy = 20 + rnd() * 60;
    const arcs = Array.from({ length: 5 }, (_, i) => ({
      r: 10 + i * (7 + rnd() * 6),
      start: rnd() * 360,
      sweep: 70 + rnd() * 200,
      w: i % 2 ? 0.6 : 1.4,
      o: 0.35 + rnd() * 0.65,
    }));
    const lines = Array.from({ length: 6 }, () => ({ x: rnd() * 100, h: 15 + rnd() * 70, y: rnd() * 30 }));
    return { cx, cy, arcs, lines };
  }, [seed]);

  const polar = (cx: number, cy: number, r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };

  return (
    <div className={cn("relative aspect-square overflow-hidden bg-[var(--nd-raised)]", className)}>
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        {shapes.lines.map((l, i) => (
          <line key={i} x1={l.x} x2={l.x} y1={l.y} y2={l.y + l.h} stroke="var(--nd-line-strong)" strokeWidth="0.5" />
        ))}
        <g
          style={
            playing
              ? { transformOrigin: `${shapes.cx}px ${shapes.cy}px`, animation: "nd-spin 40s linear infinite" }
              : undefined
          }
        >
          {shapes.arcs.map((a, i) => {
            const [x1, y1] = polar(shapes.cx, shapes.cy, a.r, a.start);
            const [x2, y2] = polar(shapes.cx, shapes.cy, a.r, a.start + a.sweep);
            return (
              <path
                key={i}
                d={`M${x1} ${y1} A${a.r} ${a.r} 0 ${a.sweep > 180 ? 1 : 0} 1 ${x2} ${y2}`}
                fill="none"
                stroke="var(--nd-accent)"
                strokeWidth={a.w}
                opacity={a.o}
              />
            );
          })}
        </g>
        <circle cx={shapes.cx} cy={shapes.cy} r="1.6" fill="var(--nd-accent)" />
      </svg>
      <div className="pointer-events-none absolute inset-0 border border-[var(--nd-line)]" />
    </div>
  );
}
