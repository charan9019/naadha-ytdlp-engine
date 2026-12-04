"use client";
import { cn } from "@/lib/utils";
import { useCanMutate, useGlobalStore } from "@/store/global";
import { Lock, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react";
import { Tip } from "../ui/kit";
import { Artwork } from "./Artwork";
import { Timeline } from "./Timeline";
import { useCurrentTrack } from "./track";
import { Volume } from "./Volume";
import { SyncReadout } from "./SyncReadout";

/** Shared actions so buttons and hotkeys behave identically */
export function useTransportActions() {
  const canMutate = useCanMutate();
  const isShuffled = useGlobalStore((s) => s.isShuffled);
  const count = useGlobalStore((s) => s.audioSources.length);
  return {
    canMutate,
    togglePlay: () => {
      if (!canMutate) return;
      const st = useGlobalStore.getState();
      if (st.audioSources.length === 0) return;
      if (st.isPlaying) st.broadcastPause();
      else st.broadcastPlay();
    },
    next: () => {
      if (canMutate && count > 1) useGlobalStore.getState().skipToNextTrack();
    },
    prev: () => {
      if (canMutate && count > 1 && !isShuffled) useGlobalStore.getState().skipToPreviousTrack();
    },
    seekBy: (delta: number) => {
      if (!canMutate) return;
      const st = useGlobalStore.getState();
      if (st.duration <= 0) return;
      const pos = Math.min(st.duration - 0.1, Math.max(0, st.getCurrentTrackPosition() + delta));
      if (st.isPlaying) st.broadcastPlay(pos);
      else useGlobalStore.setState({ currentTime: pos });
    },
  };
}

export function Transport({ compact }: { compact?: boolean }) {
  const a = useTransportActions();
  const isPlaying = useGlobalStore((s) => s.isPlaying);
  const isShuffled = useGlobalStore((s) => s.isShuffled);
  const repeatMode = useGlobalStore((s) => s.repeatMode);
  const toggleShuffle = useGlobalStore((s) => s.toggleShuffle);
  const cycleRepeat = useGlobalStore((s) => s.cycleRepeatMode);
  const track = useCurrentTrack();
  const empty = track.count === 0;
  const multi = track.count > 1;
  const RepeatIcon = repeatMode === "one" ? Repeat1 : Repeat;

  const play = (
    <Tip label={!a.canMutate ? "Only admins can control playback" : isPlaying ? "Pause" : "Play"} kbd="Space">
      <button
        type="button"
        onClick={a.togglePlay}
        disabled={!a.canMutate || empty}
        aria-label={isPlaying ? "Pause" : "Play"}
        className="nd-btn nd-btn-primary nd-notch relative !size-12 !rounded-none !p-0"
      >
        {!a.canMutate ? (
          <Lock className="size-4" />
        ) : isPlaying ? (
          <Pause className="size-5 fill-current" />
        ) : (
          <Play className="size-5 translate-x-px fill-current" />
        )}
      </button>
    </Tip>
  );

  const controls = (
    <div className="flex items-center justify-center gap-1.5">
      <Tip label={isShuffled ? "Shuffle on" : "Shuffle off"}>
        <button
          type="button"
          className="nd-icon-btn"
          data-on={isShuffled}
          onClick={() => a.canMutate && toggleShuffle()}
          disabled={!a.canMutate || !multi}
          aria-pressed={isShuffled}
          aria-label="Shuffle"
        >
          <Shuffle className="size-4" />
        </button>
      </Tip>
      <Tip label="Previous" kbd="[">
        <button
          type="button"
          className="nd-icon-btn"
          onClick={a.prev}
          disabled={!a.canMutate || !multi || isShuffled}
          aria-label="Previous track"
        >
          <SkipBack className="size-4 fill-current" />
        </button>
      </Tip>
      {play}
      <Tip label="Next" kbd="]">
        <button
          type="button"
          className="nd-icon-btn"
          onClick={a.next}
          disabled={!a.canMutate || !multi}
          aria-label="Next track"
        >
          <SkipForward className="size-4 fill-current" />
        </button>
      </Tip>
      <Tip label={repeatMode === "off" ? "Repeat off" : repeatMode === "all" ? "Repeat queue" : "Repeat one"}>
        <button
          type="button"
          className="nd-icon-btn"
          data-on={repeatMode !== "off"}
          onClick={cycleRepeat}
          aria-label={`Repeat: ${repeatMode}`}
        >
          <RepeatIcon className="size-4" />
        </button>
      </Tip>
    </div>
  );

  return (
    <div
      className="nd-hair-t nd-panel-flat relative z-20 shrink-0 border-x-0 border-b-0"
      style={{
        minHeight: "var(--nd-bar-h)",
        background: "rgb(var(--nd-surface-rgb) / var(--nd-panel-alpha))",
        backdropFilter: "blur(var(--nd-panel-blur))",
      }}
    >
      <div
        className={cn(
          "mx-auto grid h-full max-w-[1500px] items-center gap-x-6 gap-y-1 px-[var(--nd-pad)] py-2",
          compact ? "grid-cols-[auto_1fr]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)]"
        )}
      >
        {/* Left: what is playing */}
        <div className={cn("flex min-w-0 items-center gap-3", compact ? "order-1" : "hidden lg:flex")}>
          <Artwork seed={track.title} playing={isPlaying} className="size-11 shrink-0" />
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium">{track.title || "Nothing selected"}</div>
            <div className="nd-label mt-0.5 truncate">
              {empty
                ? "Queue empty"
                : `Track ${String(track.index + 1).padStart(2, "0")} / ${String(track.count).padStart(2, "0")}`}
            </div>
          </div>
        </div>

        {/* Centre: controls + ruler */}
        <div className={cn("flex min-w-0 flex-col gap-1", compact ? "order-3 col-span-2" : "")}>
          {!compact && controls}
          <Timeline />
        </div>

        {compact && <div className="order-2 justify-self-end">{controls}</div>}

        {/* Right: volume + sync */}
        <div className={cn("hidden items-center justify-end gap-4 lg:flex", compact && "!hidden")}>
          <SyncReadout />
          <Volume />
        </div>
      </div>
    </div>
  );
}
