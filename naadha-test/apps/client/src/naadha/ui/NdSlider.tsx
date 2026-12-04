"use client";
import { cn } from "@/lib/utils";
import { useCallback, useRef } from "react";

interface NdSliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  onCommit?: (v: number) => void;
  disabled?: boolean;
  label: string;
  className?: string;
  /** Number of tick marks drawn under the line */
  ticks?: number;
}

/**
 * Fader-style slider: a hairline track, a filled segment and a slim vertical handle.
 * Pointer + keyboard. Built from scratch, no native range input.
 */
export function NdSlider({
  value,
  min = 0,
  max = 1,
  step = 0.01,
  onChange,
  onCommit,
  disabled,
  label,
  className,
  ticks = 0,
}: NdSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const last = useRef(value);
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  const fromEvent = useCallback(
    (clientX: number) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r || r.width === 0) return value;
      const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      const raw = min + t * (max - min);
      const snapped = Math.round(raw / step) * step;
      return Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
    },
    [min, max, step, value]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = fromEvent(e.clientX);
    last.current = v;
    onChange(v);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || disabled) return;
    const v = fromEvent(e.clientX);
    last.current = v;
    onChange(v);
  };
  const end = () => {
    if (!dragging.current) return;
    dragging.current = false;
    onCommit?.(last.current);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    const big = (max - min) / 10;
    let v = value;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") v = value + (e.shiftKey ? big : step * 5);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") v = value - (e.shiftKey ? big : step * 5);
    else if (e.key === "Home") v = min;
    else if (e.key === "End") v = max;
    else return;
    e.preventDefault();
    v = Math.min(max, Math.max(min, v));
    onChange(v);
    onCommit?.(v);
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
      className={cn(
        "group relative h-6 w-full touch-none select-none outline-none",
        disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer",
        className
      )}
    >
      <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--nd-line-strong)]" />
      <div
        className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-[var(--nd-accent)]"
        style={{ width: `${pct}%` }}
      />
      {ticks > 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+5px)] flex justify-between">
          {Array.from({ length: ticks }).map((_, i) => (
            <span key={i} className="h-[3px] w-px bg-[var(--nd-line-strong)]" />
          ))}
        </div>
      )}
      <div
        className="absolute top-1/2 h-4 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-[var(--nd-text)] transition-[height,background-color] duration-100 group-hover:h-5 group-focus-visible:bg-[var(--nd-accent)] group-active:h-5 group-active:bg-[var(--nd-accent)]"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}
