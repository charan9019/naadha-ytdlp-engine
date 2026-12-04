"use client";
import { cn } from "@/lib/utils";
import { useGlobalStore } from "@/store/global";
import { Artwork } from "./Artwork";
import { useCurrentTrack } from "./track";
import { Visualizer } from "./Visualizer";

/** The "now playing" surface: artwork, title, signal readout and the spectrum. */
export function Stage({ className }: { className?: string }) {
  const t = useCurrentTrack();
  const isPlaying = useGlobalStore((s) => s.isPlaying);
  const isSynced = useGlobalStore((s) => s.isSynced);
  const offset = useGlobalStore((s) => s.offsetEstimate);
  const users = useGlobalStore((s) => s.connectedClients.length);

  const state = t.count === 0 ? "No tracks" : t.status === "loading" ? "Loading" : isPlaying ? "Playing" : "Paused";

  return (
    <section
      className={cn("nd-ambient relative flex min-h-0 flex-col overflow-hidden", className)}
      aria-label="Now playing"
    >
      <div className="flex min-h-0 flex-1 items-center gap-6 px-[calc(var(--nd-pad)*1.5)] pt-6 lg:gap-8">
        <Artwork
          seed={t.title}
          playing={isPlaying}
          className="nd-marks hidden size-36 shrink-0 sm:block lg:size-44 xl:size-52"
        />
        <div className="min-w-0 flex-1">
          <div className="nd-label mb-2 flex items-center gap-2">
            <span
              className={cn(
                "inline-block size-1.5 rounded-full",
                isPlaying ? "bg-[var(--nd-accent)]" : "bg-[var(--nd-text-faint)]"
              )}
              style={isPlaying ? { animation: "nd-blink 1.4s ease-in-out infinite" } : undefined}
            />
            {state}
          </div>
          <h1 className="line-clamp-2 text-2xl font-semibold leading-[1.1] tracking-tight sm:text-3xl xl:text-4xl">
            {t.title || "Waiting for music"}
          </h1>
          <dl className="mt-4 grid max-w-md grid-cols-3 gap-4">
            {[
              ["Track", t.count ? `${String(t.index + 1).padStart(2, "0")}/${String(t.count).padStart(2, "0")}` : "--"],
              ["Listeners", String(users)],
              ["Clock", isSynced ? `${offset >= 0 ? "+" : ""}${offset.toFixed(1)}ms` : "syncing"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="nd-label !text-[9px]">{k}</dt>
                <dd className="mt-0.5 font-mono text-sm tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="h-24 shrink-0 px-[var(--nd-pad)] pb-2 pt-3 lg:h-32">
        <Visualizer />
      </div>
    </section>
  );
}
