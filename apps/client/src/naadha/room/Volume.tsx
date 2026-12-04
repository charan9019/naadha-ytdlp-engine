"use client";
import { cn } from "@/lib/utils";
import { useCanMutate, useGlobalStore } from "@/store/global";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import { useMemo, useState } from "react";
import { throttle } from "throttle-debounce";
import { NdSlider } from "../ui/NdSlider";
import { Tip } from "../ui/kit";

/**
 * Two separate ideas, kept visibly separate:
 *  - the fader is the ROOM volume (shared, only people with control can move it)
 *  - the speaker button is a LOCAL mute (only this device)
 */
export function Volume({ className, wide }: { className?: string; wide?: boolean }) {
  const canMutate = useCanMutate();
  const globalVolume = useGlobalStore((s) => s.globalVolume);
  const isMuted = useGlobalStore((s) => s.isMuted);
  const toggleMute = useGlobalStore((s) => s.toggleMute);
  const send = useGlobalStore((s) => s.sendGlobalVolumeUpdate);
  // While dragging, show the draft; otherwise follow the room's value (so remote changes appear)
  const [draft, setDraft] = useState<number | null>(null);
  const local = draft ?? globalVolume;

  const throttled = useMemo(() => throttle(60, (v: number) => send(v)), [send]);

  const Icon = isMuted || local === 0 ? VolumeX : local < 0.5 ? Volume1 : Volume2;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Tip label={isMuted ? "Unmute this device" : "Mute this device"} kbd="M">
        <button
          type="button"
          className="nd-icon-btn"
          data-on={isMuted}
          onClick={toggleMute}
          aria-pressed={isMuted}
          aria-label="Mute this device"
        >
          <Icon className="size-4" />
        </button>
      </Tip>
      <div className={cn(wide ? "w-full" : "w-24")}>
        <NdSlider
          label="Room volume"
          value={local}
          min={0}
          max={1}
          step={0.01}
          disabled={!canMutate}
          ticks={wide ? 0 : 5}
          onChange={(v) => {
            setDraft(v);
            throttled(v);
          }}
          onCommit={(v) => {
            setDraft(null);
            send(v);
          }}
        />
      </div>
      <span className="w-8 text-right font-mono text-[10px] tabular-nums text-[var(--nd-text-faint)]">
        {Math.round(local * 100)}
      </span>
    </div>
  );
}
