"use client";
import { cn, formatTime } from "@/lib/utils";
import { useCanMutate, useGlobalStore } from "@/store/global";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Ruler-style seek bar. Not an <input>: a field of fine ticks that fill with the
 * accent as the track plays. Drag anywhere to seek. Hover shows the time under the pointer.
 * The playhead moves by writing to the DOM each frame, so React never re-renders at 60fps.
 */
export function Timeline({ className }: { className?: string }) {
  const canMutate = useCanMutate();
  const isPlaying = useGlobalStore((s) => s.isPlaying);
  const duration = useGlobalStore((s) => s.duration);
  const currentTime = useGlobalStore((s) => s.currentTime);
  const getPos = useGlobalStore((s) => s.getCurrentTrackPosition);

  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const dragPos = useRef<number | null>(null);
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

  // Frame loop while playing; static paint otherwise
  useEffect(() => {
    if (!isPlaying) {
      paint(dragPos.current ?? currentTime);
      return;
    }
    let raf = 0;
    const loop = () => {
      paint(dragPos.current ?? getPos());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, currentTime, getPos, paint]);

  const posFromX = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || r.width === 0 || duration <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * duration;
  };

  const commit = (pos: number) => {
    const st = useGlobalStore.getState();
    if (st.isPlaying) st.broadcastPlay(pos);
    else useGlobalStore.setState({ currentTime: pos });
  };

  const down = (e: React.PointerEvent) => {
    if (!canMutate || duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragPos.current = posFromX(e.clientX);
    paint(dragPos.current);
  };
  const move = (e: React.PointerEvent) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (r && duration > 0) setHover({ x: e.clientX - r.left, t: posFromX(e.clientX) });
    if (dragPos.current !== null) {
      dragPos.current = posFromX(e.clientX);
      paint(dragPos.current);
    }
  };
  const up = () => {
    if (dragPos.current === null) return;
    const p = dragPos.current;
    dragPos.current = null;
    setDragging(false);
    commit(p);
  };
  const key = (e: React.KeyboardEvent) => {
    if (!canMutate || duration <= 0) return;
    const cur = useGlobalStore.getState().getCurrentTrackPosition();
    const step = e.shiftKey ? 15 : 5;
    if (e.key === "ArrowRight") commit(Math.min(duration - 0.1, cur + step));
    else if (e.key === "ArrowLeft") commit(Math.max(0, cur - step));
    else if (e.key === "Home") commit(0);
    else return;
    e.preventDefault();
  };

  const ticks = (color: string) => ({
    backgroundImage: `linear-gradient(90deg, ${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
    backgroundSize: "5px 38%, 50px 78%",
    backgroundPosition: "left bottom, left bottom",
    backgroundRepeat: "repeat-x, repeat-x",
  });

  const disabled = !canMutate || duration <= 0;

  return (
    <div className={cn("flex w-full items-center gap-3", className)}>
      <span ref={timeRef} className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--nd-text)]">
        00:00
      </span>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        aria-disabled={disabled}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHover(null)}
        onKeyDown={key}
        className={cn(
          "group relative h-8 flex-1 touch-none select-none outline-none",
          disabled ? "cursor-default" : "cursor-pointer"
        )}
      >
        {/* baseline */}
        <div className="absolute inset-x-0 bottom-0 h-px bg-[var(--nd-line-strong)]" />
        {/* idle ticks */}
        <div className="absolute inset-0" style={ticks("var(--nd-line-strong)")} />
        {/* played ticks */}
        <div
          ref={fillRef}
          className="absolute inset-0"
          style={{ ...ticks("var(--nd-accent)"), clipPath: "inset(0 100% 0 0)" }}
        />
        <div
          ref={headRef}
          className="absolute inset-y-0 z-10 w-px -translate-x-1/2 bg-[var(--nd-accent)]"
          style={{ left: "0%" }}
        >
          <span
            className={cn(
              "absolute -top-0.5 left-1/2 size-1.5 -translate-x-1/2 rotate-45 bg-[var(--nd-accent)] transition-transform",
              dragging && "scale-150"
            )}
          />
        </div>
        {/* hover marker + time */}
        {hover && !disabled && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 w-px bg-[var(--nd-text)] opacity-30"
              style={{ left: hover.x }}
            />
            <div
              className="pointer-events-none absolute -top-6 -translate-x-1/2 border border-[var(--nd-line-strong)] bg-[var(--nd-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--nd-text)]"
              style={{ left: Math.max(18, hover.x) }}
            >
              {formatTime(hover.t)}
            </div>
          </>
        )}
        {duration <= 0 && (
          <div className="absolute inset-x-0 bottom-0 h-px animate-pulse bg-[var(--nd-accent)] opacity-40" />
        )}
        {!canMutate && duration > 0 && <div className="sr-only">Only room admins can seek</div>}
      </div>
      <span className="w-11 shrink-0 font-mono text-[11px] tabular-nums text-[var(--nd-text-faint)]">
        {duration > 0 ? formatTime(duration) : "--:--"}
      </span>
    </div>
  );
}
