"use client";
import { UserGrid } from "@/components/room/UserGrid";
import { LowPassControl } from "@/components/dashboard/LowPassControl";
import { MetronomeButton } from "@/components/dashboard/Metronome";
import { cn } from "@/lib/utils";
import { useCanMutate, useGlobalStore } from "@/store/global";
import { Orbit } from "lucide-react";
import { SectionHead } from "../ui/kit";

export function EffectsPanel() {
  const canMutate = useCanMutate();
  const start = useGlobalStore((s) => s.startSpatialAudio);
  const stop = useGlobalStore((s) => s.sendStopSpatialAudio);
  const busy = useGlobalStore((s) => s.isInitingSystem);
  const spatialOn = useGlobalStore((s) => s.isSpatialAudioEnabled);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto scrollbar-thin">
      <SectionHead
        title="Spatial field"
        right={
          <span className={cn("nd-label", spatialOn && "!text-[var(--nd-accent)]")}>
            {spatialOn ? "Active" : "Idle"}
          </span>
        }
      />
      <div className="px-[var(--nd-pad)]">
        <p className="mb-3 text-xs leading-relaxed text-[var(--nd-text-dim)]">
          Drag the source across the field. Each device gets louder or quieter by distance. Best when people sit in the
          same space.
        </p>
        <UserGrid />
      </div>

      <SectionHead title="Rotation" className="nd-hair-t mt-4" />
      <div className="flex items-center gap-2 px-[var(--nd-pad)] pb-4">
        <button
          type="button"
          className="nd-btn nd-btn-primary flex-1"
          disabled={busy || !canMutate}
          onClick={() => canMutate && start()}
        >
          <Orbit className="size-3.5" /> Start
        </button>
        <button
          type="button"
          className="nd-btn nd-btn-ghost flex-1"
          disabled={busy || !canMutate}
          onClick={() => canMutate && stop()}
        >
          Stop
        </button>
      </div>

      <SectionHead title="Tone" className="nd-hair-t" />
      <div className="px-[var(--nd-pad)] pb-4">
        <LowPassControl />
      </div>

      <SectionHead title="Metronome" className="nd-hair-t" />
      <div className="px-[var(--nd-pad)] pb-6">
        <MetronomeButton />
      </div>
    </div>
  );
}
