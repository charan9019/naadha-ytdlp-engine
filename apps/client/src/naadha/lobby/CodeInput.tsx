"use client";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";

/** Six-cell room code field. One real input underneath, so paste, autofill and mobile keyboards work. */
export function CodeInput({
  value,
  onChange,
  onSubmit,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  invalid?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [focus, setFocus] = useState(false);
  return (
    <div className="relative" onClick={() => ref.current?.focus()}>
      <input
        ref={ref}
        value={value}
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        maxLength={12}
        aria-label="Room code, 6 digits"
        data-lpignore="true"
        data-1p-ignore
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
      />
      <div className="flex gap-2" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => {
          const ch = value[i];
          const active = focus && i === Math.min(value.length, 5);
          return (
            <div
              key={i}
              className={cn(
                "relative grid h-14 flex-1 place-items-center border font-mono text-2xl font-semibold transition-colors",
                invalid
                  ? "border-[var(--nd-bad)]"
                  : active
                    ? "border-[var(--nd-accent)] bg-[rgb(var(--nd-accent-rgb)/0.06)]"
                    : ch
                      ? "border-[var(--nd-line-strong)]"
                      : "border-[var(--nd-line)]"
              )}
            >
              {ch ??
                (active ? (
                  <span className="h-6 w-px animate-caret-blink bg-[var(--nd-accent)]" />
                ) : (
                  <span className="text-[var(--nd-text-faint)] opacity-40">·</span>
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
