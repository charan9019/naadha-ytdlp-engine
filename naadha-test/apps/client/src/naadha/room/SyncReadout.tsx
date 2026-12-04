"use client";
import { audioContextManager } from "@/lib/audioContextManager";
import { useGlobalStore } from "@/store/global";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { useState } from "react";
import { Tip } from "../ui/kit";

const STEPS = [10, 50, 100] as const;

/** Sync offset readout with manual nudge. Useful on Bluetooth, where the browser can't know the delay. */
export function SyncReadout({ expanded }: { expanded?: boolean }) {
  const nudge = useGlobalStore((s) => s.nudge);
  const nudgeMs = useGlobalStore((s) => s.nudgeOffsetMs);
  const rtt = useGlobalStore((s) => s.roundTripEstimate);
  const offset = useGlobalStore((s) => s.offsetEstimate);
  const [i, setI] = useState(1);
  const step = STEPS[i];
  const shown = -nudgeMs;

  return (
    <div className="flex items-center gap-1">
      <Tip label={`Play earlier by ${step}ms`}>
        <button
          type="button"
          className="nd-icon-btn !size-7"
          onClick={() => nudge({ amountMs: step })}
          aria-label="Play earlier"
        >
          <ChevronsLeft className="size-3.5" />
        </button>
      </Tip>
      <Tip label="Click to change the nudge step">
        <button
          type="button"
          onClick={() => setI((i + 1) % STEPS.length)}
          className="min-w-[4.5rem] text-center"
          aria-label="Nudge step"
        >
          <div
            className="font-mono text-[11px] tabular-nums"
            style={{ color: shown === 0 ? "var(--nd-text-dim)" : "var(--nd-accent)" }}
          >
            {shown > 0 ? "+" : ""}
            {shown}ms
          </div>
          <div className="nd-label !text-[9px]">
            {expanded ? `RTT ${rtt.toFixed(0)} · OFF ${offset.toFixed(1)} · ±${step}` : `Nudge ±${step}`}
          </div>
        </button>
      </Tip>
      <Tip label={`Play later by ${step}ms`}>
        <button
          type="button"
          className="nd-icon-btn !size-7"
          onClick={() => nudge({ amountMs: -step })}
          aria-label="Play later"
        >
          <ChevronsRight className="size-3.5" />
        </button>
      </Tip>
    </div>
  );
}

export const outputLatencyMs = () => Math.round((audioContextManager.getContext().outputLatency ?? 0) * 1000);
