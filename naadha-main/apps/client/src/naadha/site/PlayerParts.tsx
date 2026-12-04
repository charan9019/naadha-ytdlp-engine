"use client";
import { usePlayer } from "@/player/store";
import { useLibrary } from "@/player/library";
import { cn } from "@/lib/utils";
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NdSlider } from "../ui/NdSlider";
import { Tip } from "../ui/kit";

export function useCurrentMeta() {
  const ref = usePlayer((s) => s.queue[s.index]);
  return useLibrary((s) => (ref ? (s.tracks.find((t) => t.id === ref.id) ?? null) : null));
}

export function PlayerControls({ big }: { big?: boolean }) {
  const isPlaying = usePlayer((s) => s.isPlaying);
  const loading = usePlayer((s) => s.isLoading);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const empty = usePlayer((s) => s.queue.length === 0);
  const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;
  const p = usePlayer.getState;
  return (
    <div className="flex items-center justify-center gap-1.5">
      <Tip label={shuffle ? "Shuffle on" : "Shuffle off"} kbd="S">
        <button
          type="button"
          className="nd-icon-btn"
          data-on={shuffle}
          aria-pressed={shuffle}
          aria-label="Shuffle"
          onClick={() => p().toggleShuffle()}
        >
          <Shuffle className="size-4" />
        </button>
      </Tip>
      <Tip label="Previous" kbd="[">
        <button
          type="button"
          className="nd-icon-btn"
          aria-label="Previous track"
          disabled={empty}
          onClick={() => void p().prev()}
        >
          <SkipBack className="size-4 fill-current" />
        </button>
      </Tip>
      <Tip label={isPlaying ? "Pause" : "Play"} kbd="Space">
        <button
          type="button"
          disabled={empty}
          aria-label={isPlaying ? "Pause" : "Play"}
          onClick={() => void p().togglePlay()}
          className={cn("nd-btn nd-btn-primary nd-notch relative !rounded-none !p-0", big ? "!size-16" : "!size-12")}
        >
          {loading ? (
            <Loader2 className="size-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className={cn("fill-current", big ? "size-7" : "size-5")} />
          ) : (
            <Play className={cn("translate-x-px fill-current", big ? "size-7" : "size-5")} />
          )}
        </button>
      </Tip>
      <Tip label="Next" kbd="]">
        <button
          type="button"
          className="nd-icon-btn"
          aria-label="Next track"
          disabled={empty}
          onClick={() => void p().next()}
        >
          <SkipForward className="size-4 fill-current" />
        </button>
      </Tip>
      <Tip label={repeat === "off" ? "Repeat off" : repeat === "all" ? "Repeat queue" : "Repeat one"} kbd="R">
        <button
          type="button"
          className="nd-icon-btn"
          data-on={repeat !== "off"}
          aria-label={`Repeat: ${repeat}`}
          onClick={() => p().cycleRepeat()}
        >
          <RepeatIcon className="size-4" />
        </button>
      </Tip>
    </div>
  );
}

export function PlayerVolume({ className, wide }: { className?: string; wide?: boolean }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const Icon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Tip label={muted ? "Unmute" : "Mute"} kbd="M">
        <button
          type="button"
          className="nd-icon-btn"
          data-on={muted}
          aria-pressed={muted}
          aria-label="Mute"
          onClick={() => usePlayer.getState().toggleMute()}
        >
          <Icon className="size-4" />
        </button>
      </Tip>
      <div className={wide ? "w-full" : "w-24"}>
        <NdSlider
          label="Volume"
          value={muted ? 0 : volume}
          min={0}
          max={1}
          step={0.01}
          ticks={wide ? 0 : 5}
          onChange={(v) => usePlayer.getState().setVolume(v)}
        />
      </div>
      <span className="w-8 text-right font-mono text-[10px] tabular-nums text-[var(--nd-text-faint)]">
        {Math.round((muted ? 0 : volume) * 100)}
      </span>
    </div>
  );
}
