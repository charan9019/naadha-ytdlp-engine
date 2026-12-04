"use client";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/player/store";
import { Maximize2 } from "lucide-react";
import { Artwork } from "../room/Artwork";
import { RulerSeek } from "../ui/RulerSeek";
import { Tip } from "../ui/kit";
import { PlayerControls, PlayerVolume, useCurrentMeta } from "./PlayerParts";

export function MiniPlayer() {
  const meta = useCurrentMeta();
  const queueLen = usePlayer((s) => s.queue.length);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const restPos = usePlayer((s) => s.restoredPos);
  const getPos = usePlayer((s) => s.getPosition);
  if (queueLen === 0) return null;

  const seek = (
    <RulerSeek
      getPosition={getPos}
      restPosition={restPos}
      duration={meta?.duration ?? 0}
      playing={isPlaying}
      disabled={!meta}
      onSeek={(s) => void usePlayer.getState().seek(s)}
      compact
    />
  );
  const info = (
    <button
      type="button"
      onClick={() => usePlayer.getState().setFull(true)}
      className="flex min-w-0 items-center gap-3 text-left"
      aria-label="Open full-screen player"
    >
      <Artwork seed={`${meta?.title ?? ""}${meta?.artist ?? ""}`} playing={isPlaying} className="size-11 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">{meta?.title ?? "Unavailable track"}</span>
        <span className="block truncate text-[11px] text-[var(--nd-text-dim)]">{meta?.artist ?? ""}</span>
      </span>
    </button>
  );

  return (
    <div
      role="region"
      aria-label="Mini player"
      className="nd-hair-t relative z-30 shrink-0 border-x-0 border-b-0"
      style={{
        background: "rgb(var(--nd-surface-rgb) / var(--nd-panel-alpha))",
        backdropFilter: "blur(var(--nd-panel-blur))",
      }}
    >
      {/* Desktop and tablet */}
      <div
        className="mx-auto hidden max-w-[1500px] grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)] items-center gap-6 px-[var(--nd-pad)] py-2 md:grid"
        style={{ minHeight: "var(--nd-bar-h)" }}
      >
        {info}
        <div className="flex min-w-0 flex-col gap-1">
          <PlayerControls />
          {seek}
        </div>
        <div className="flex items-center justify-end gap-3">
          <PlayerVolume className="hidden lg:flex" />
          <Tip label="Full-screen player" kbd="F">
            <button
              type="button"
              className="nd-icon-btn"
              aria-label="Full-screen player"
              onClick={() => usePlayer.getState().setFull(true)}
            >
              <Maximize2 className="size-4" />
            </button>
          </Tip>
        </div>
      </div>
      {/* Phone */}
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-3 py-2 md:hidden")}>
        {info}
        <PlayerControls />
        <div className="col-span-2">{seek}</div>
      </div>
    </div>
  );
}
