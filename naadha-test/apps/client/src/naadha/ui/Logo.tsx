import { cn } from "@/lib/utils";

/** NAADHA mark: a notched frame holding a live signal. */
export function Mark({ className, animate = false }: { className?: string; animate?: boolean }) {
  const bars = [6, 14, 22, 12, 18, 8];
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7 shrink-0", className)} aria-hidden>
      <path d="M1 1h24l6 6v24H7l-6-6z" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
      {bars.map((h, i) => (
        <rect
          key={i}
          x={5.5 + i * 3.8}
          y={16 - h / 2}
          width="2"
          height={h}
          fill="var(--nd-accent)"
          style={
            animate
              ? {
                  transformOrigin: `${6.5 + i * 3.8}px 16px`,
                  animation: `nd-blink ${1 + i * 0.17}s ease-in-out infinite`,
                }
              : undefined
          }
        />
      ))}
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "select-none text-[13px] font-semibold uppercase tracking-[0.42em] text-[var(--nd-text)]",
        className
      )}
    >
      Naadha
    </span>
  );
}

export function Logo({ className, animate }: { className?: string; animate?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-[var(--nd-text)]", className)}>
      <Mark animate={animate} />
      <Wordmark />
    </span>
  );
}
