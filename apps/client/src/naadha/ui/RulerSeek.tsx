"use client";
import { cn, formatTime } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  getPosition: () => number;
  restPosition: number;
  duration: number;
  playing: boolean;
  disabled?: boolean;
  onSeek: (sec: number) => void;
  className?: string;
  compact?: boolean;
}

/** The NAADHA ruler seek bar, driven by props so any player can use it. */
export function RulerSeek({
  getPosition,
  restPosition,
  duration,
  playing,
  disabled,
  onSeek,
  className,
  compact,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const drag = useRef<number | null>(null);
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const paint = useCallback(
    (pos: number) => {
      const p = duration > 0 ? Math.min(1, Math.max(0, pos / duration)) : 0;
      if (fillRef.current) fillRef.current.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`;
      if (headRef.current) headRef.current.style.left = `${p * 100}%`;
      if (timeRef.current) timeRef.current.textContent = formatTime(pos);
    },
    [duration]
  );

  useEffect(() => {
    if (!playing) {
      paint(drag.current ?? restPosition);
      return;
    }
    let raf = 0;
    const loop = () => {
      paint(drag.current ?? getPosition());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, restPosition, getPosition, paint]);

  const posFromX = (x: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || !r.width || duration <= 0) return 0;
    return Math.min(1, Math.max(0, (x - r.left) / r.width)) * duration;
  };
  const off = disabled || duration <= 0;
  const down = (e: React.PointerEvent) => {
    if (off) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    drag.current = posFromX(e.clientX);
    paint(drag.current);
  };
  const move = (e: React.PointerEvent) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (r && duration > 0) setHover({ x: e.clientX - r.left, t: posFromX(e.clientX) });
    if (drag.current !== null) {
      drag.current = posFromX(e.clientX);
      paint(drag.current);
    }
  };
  const up = () => {
    if (drag.current === null) return;
    const p = drag.current;
    drag.current = null;
    setDragging(false);
    onSeek(p);
  };
  const key = (e: React.KeyboardEvent) => {
    if (off) return;
    const cur = getPosition();
    const step = e.shiftKey ? 15 : 5;
    if (e.key === "ArrowRight") onSeek(Math.min(duration - 0.1, cur + step));
    else if (e.key === "ArrowLeft") onSeek(Math.max(0, cur - step));
    else if (e.key === "Home") onSeek(0);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const ticks = (c: string) => ({
    backgroundImage: `linear-gradient(90deg, ${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`,
    backgroundSize: "5px 38%, 50px 78%",
    backgroundPosition: "left bottom, left bottom",
    backgroundRepeat: "repeat-x, repeat-x",
  });

  return (
    <div className={cn("flex w-full items-center gap-3", className)}>
      <span ref={timeRef} className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--nd-text)]">
        00:00
      </span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={off ? -1 : 0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(restPosition)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHover(null)}
        onKeyDown={key}
        className={cn(
          "relative flex-1 touch-none select-none outline-none",
          compact ? "h-6" : "h-8",
          off ? "cursor-default" : "cursor-pointer"
        )}
      >
        <div className="absolute inset-x-0 bottom-0 h-px bg-[var(--nd-line-strong)]" />
        <div className="absolute inset-0" style={ticks("var(--nd-line-strong)")} />
        <div
          ref={fillRef}
          className="absolute inset-0"
          style={{ ...ticks("var(--nd-accent)"), clipPath: "inset(0 100% 0 0)" }}
        />
        <div ref={headRef} className="absolute inset-y-0 z-10 w-px -translate-x-1/2 bg-[var(--nd-accent)]">
          <span
            className={cn(
              "absolute -top-0.5 left-1/2 size-1.5 -translate-x-1/2 rotate-45 bg-[var(--nd-accent)] transition-transform",
              dragging && "scale-150"
            )}
          />
        </div>
        {hover && !off && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 w-px bg-[var(--nd-text)] opacity-30"
              style={{ left: hover.x }}
            />
            <div
              className="pointer-events-none absolute -top-6 -translate-x-1/2 border border-[var(--nd-line-strong)] bg-[var(--nd-surface)] px-1.5 py-0.5 font-mono text-[10px]"
              style={{ left: Math.max(18, hover.x) }}
            >
              {formatTime(hover.t)}
            </div>
          </>
        )}
      </div>
      <span className="w-11 shrink-0 font-mono text-[11px] tabular-nums text-[var(--nd-text-faint)]">
        {duration > 0 ? formatTime(duration) : "--:--"}
      </span>
    </div>
  );
}
