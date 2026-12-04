"use client";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import * as React from "react";

/** Section header: mono label + optional right slot */
export function SectionHead({
  title,
  right,
  className,
}: {
  title: string;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex h-9 items-center justify-between px-[var(--nd-pad)]", className)}>
      <span className="nd-label">{title}</span>
      {right}
    </div>
  );
}

/** Tooltip with an optional keyboard hint */
export function Tip({
  label,
  kbd,
  children,
  side = "top",
}: {
  label: string;
  kbd?: string;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
}) {
  return (
    <Tooltip delayDuration={350}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} sideOffset={8}>
        <span className="flex items-center gap-2">
          {label}
          {kbd && <span className="nd-kbd">{kbd}</span>}
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

/** Segmented control: a flat row of options with an accent underline on the active one */
export function Seg<T extends string>({
  value,
  options,
  onChange,
  className,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  className?: string;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("grid auto-cols-fr grid-flow-col border border-[var(--nd-line)] rounded-[var(--r-md)]", className)}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative h-8 px-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
              on
                ? "bg-[rgb(var(--nd-accent-rgb)/0.12)] text-[var(--nd-accent)]"
                : "text-[var(--nd-text-faint)] hover:text-[var(--nd-text)]"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Small status dot with optional pulse */
export function Dot({ tone, pulse }: { tone: "ok" | "warn" | "bad" | "idle"; pulse?: boolean }) {
  const c = { ok: "var(--nd-ok)", warn: "var(--nd-warn)", bad: "var(--nd-bad)", idle: "var(--nd-text-faint)" }[tone];
  return (
    <span className="relative inline-flex size-1.5">
      {pulse && <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: c }} />}
      <span className="relative size-1.5 rounded-full" style={{ background: c }} />
    </span>
  );
}

/** Empty state: framed, with a scan line */
export function Empty({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="nd-marks relative mx-auto my-8 flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden border border-dashed border-[var(--nd-line-strong)] px-6 py-10 text-center">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-[rgb(var(--nd-accent-rgb)/0.07)] to-transparent"
        style={{ animation: "nd-scan 3.2s linear infinite" }}
      />
      <div className="text-sm font-medium">{title}</div>
      {hint && <div className="text-xs leading-relaxed text-[var(--nd-text-dim)]">{hint}</div>}
      {action}
    </div>
  );
}
