"use client";
import { formatTime } from "@/lib/utils";
import { usePlayer } from "@/player/store";
import { useLibrary } from "@/player/library";
import { ChevronDown } from "lucide-react";
import { useEffect } from "react";
import { Artwork } from "../room/Artwork";
import { Visualizer } from "../room/Visualizer";
import { RulerSeek } from "../ui/RulerSeek";
import { PlayerControls, PlayerVolume, useCurrentMeta } from "./PlayerParts";

/** Full-screen player: big artwork, live spectrum, full controls and what plays next. */
export function FullPlayer() {
  const open = usePlayer((s) => s.fullOpen);
  const meta = useCurrentMeta();
  const isPlaying = usePlayer((s) => s.isPlaying);
  const hasStarted = usePlayer((s) => s.hasStarted);
  const restPos = usePlayer((s) => s.restoredPos);
  const getPos = usePlayer((s) => s.getPosition);
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const tracks = useLibrary((s) => s.tracks);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") usePlayer.getState().setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  const upNext = queue
    .slice(index + 1, index + 6)
    .map((r) => tracks.find((t) => t.id === r.id))
    .filter((t): t is NonNullable<typeof t> => !!t);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen player"
      className="nd-rise fixed inset-0 z-40 flex flex-col overflow-y-auto bg-[var(--nd-bg)] pb-safe"
    >
      <div className="nd-ambient pointer-events-none absolute inset-0" />
      <header className="relative flex h-12 shrink-0 items-center justify-between px-3 lg:px-6">
        <button
          type="button"
          className="nd-icon-btn"
          aria-label="Close full-screen player"
          onClick={() => usePlayer.getState().setFull(false)}
        >
          <ChevronDown className="size-5" />
        </button>
        <span className="nd-label">Now playing</span>
        <span className="w-8" />
      </header>
      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-5 pb-6 lg:flex-row lg:items-center lg:gap-12 lg:px-10">
        <div className="mx-auto w-full max-w-[min(78vw,42vh)] shrink-0 lg:max-w-sm">
          <Artwork seed={`${meta?.title ?? ""}${meta?.artist ?? ""}`} playing={isPlaying} className="nd-marks w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">
            {meta?.title ?? "Nothing playing"}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--nd-text-dim)]">{meta?.artist}</p>
          <div className="mt-5 h-24 sm:h-28">
            <Visualizer playing={isPlaying} started={hasStarted} />
          </div>
          <div className="mt-3">
            <RulerSeek
              getPosition={getPos}
              restPosition={restPos}
              duration={meta?.duration ?? 0}
              playing={isPlaying}
              disabled={!meta}
              onSeek={(s) => void usePlayer.getState().seek(s)}
            />
          </div>
          <div className="mt-4">
            <PlayerControls big />
          </div>
          <div className="mx-auto mt-4 max-w-xs">
            <PlayerVolume wide />
          </div>
          {upNext.length > 0 && (
            <div className="mt-6 border-t border-[var(--nd-line)] pt-3">
              <div className="nd-label mb-2">Up next</div>
              <ul>
                {upNext.map((t, i) => (
                  <li key={`${t.id}-${i}`}>
                    <button
                      type="button"
                      onClick={() => void usePlayer.getState().playIndex(index + 1 + i, 0)}
                      className="flex w-full items-center justify-between gap-3 py-1.5 text-left text-[13px] hover:text-[var(--nd-accent)]"
                    >
                      <span className="truncate">
                        {t.title} <span className="text-[var(--nd-text-faint)]">· {t.artist}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--nd-text-faint)]">
                        {formatTime(t.duration)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
