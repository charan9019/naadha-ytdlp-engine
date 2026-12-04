"use client";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/player/library";
import { usePlayer } from "@/player/store";
import { Search, Shuffle, Play, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Empty, Seg } from "../ui/kit";
import { fmtBytes, fmtTotal, toRef } from "./actions";
import { TrackRow } from "./TrackRows";

type Sort = "recent" | "title" | "artist" | "length";

export function ImportButton({ className, label = "Import music" }: { className?: string; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const importing = useLibrary((s) => s.importing);
  return (
    <>
      <button
        type="button"
        className={cn("nd-btn nd-btn-primary", className)}
        disabled={!!importing}
        onClick={() => ref.current?.click()}
      >
        <Upload className="size-3.5" /> {importing ? `Importing ${importing.index}/${importing.total}` : label}
      </button>
      <input
        ref={ref}
        type="file"
        multiple
        className="hidden"
        aria-label="Import audio files"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.webm"
        onChange={(e) => {
          const f = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (f.length) void useLibrary.getState().importFiles(f);
        }}
      />
    </>
  );
}

export function LibraryView() {
  const tracks = useLibrary((s) => s.tracks);
  const ready = useLibrary((s) => s.ready);
  const storage = useLibrary((s) => s.storage);
  const importing = useLibrary((s) => s.importing);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [drag, setDrag] = useState(false);

  const list = useMemo(() => {
    const f = q.trim().toLowerCase();
    const r = f ? tracks.filter((t) => `${t.title} ${t.artist}`.toLowerCase().includes(f)) : [...tracks];
    const by: Record<Sort, (a: (typeof r)[number], b: (typeof r)[number]) => number> = {
      recent: (a, b) => b.addedAt - a.addedAt,
      title: (a, b) => a.title.localeCompare(b.title),
      artist: (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title),
      length: (a, b) => b.duration - a.duration,
    };
    return r.sort(by[sort]);
  }, [tracks, q, sort]);

  const total = tracks.reduce((s, t) => s + t.duration, 0);
  const bytes = tracks.reduce((s, t) => s + t.size, 0);
  const playAll = (shuffle: boolean) => {
    const p = usePlayer.getState();
    if (shuffle && !p.shuffle) p.toggleShuffle();
    if (!shuffle && p.shuffle) p.toggleShuffle();
    const start = shuffle ? Math.floor(Math.random() * list.length) : 0;
    void p.playList(list.map(toRef), start);
  };

  return (
    <div
      className="relative min-h-full"
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = Array.from(e.dataTransfer.files);
        if (f.length) void useLibrary.getState().importFiles(f);
      }}
    >
      {drag && (
        <div className="pointer-events-none absolute inset-2 z-20 grid place-items-center border border-dashed border-[var(--nd-accent)] bg-[rgb(var(--nd-accent-rgb)/0.08)]">
          <span className="nd-label !text-[var(--nd-accent)]">Drop audio files to add them</span>
        </div>
      )}
      <header className="flex flex-wrap items-end justify-between gap-4 px-[var(--nd-pad)] pb-4 pt-6 lg:px-8">
        <div>
          <div className="nd-label mb-1">Your library</div>
          <h1 className="text-3xl font-semibold tracking-tight">My music</h1>
          <p className="mt-1.5 font-mono text-[11px] text-[var(--nd-text-dim)]">
            {tracks.length} {tracks.length === 1 ? "track" : "tracks"} · {fmtTotal(total)} · {fmtBytes(bytes)}
            {storage && ` · device storage ${Math.round((storage.used / storage.quota) * 100)}% used`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="nd-btn nd-btn-ghost" disabled={!list.length} onClick={() => playAll(true)}>
            <Shuffle className="size-3.5" /> Shuffle
          </button>
          <button type="button" className="nd-btn nd-btn-ghost" disabled={!list.length} onClick={() => playAll(false)}>
            <Play className="size-3.5" /> Play all
          </button>
          <ImportButton />
        </div>
      </header>

      {tracks.length > 0 && (
        <div className="nd-hair-t flex flex-wrap items-center gap-3 px-[var(--nd-pad)] py-3 lg:px-8">
          <label className="relative min-w-48 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--nd-text-faint)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title or artist"
              aria-label="Search your library"
              className="h-9 w-full border border-[var(--nd-line)] bg-transparent pl-9 pr-3 text-sm outline-none focus:border-[var(--nd-accent)]"
            />
          </label>
          <Seg<Sort>
            label="Sort"
            value={sort}
            onChange={setSort}
            className="w-full sm:w-auto"
            options={[
              { value: "recent", label: "Recent" },
              { value: "title", label: "Title" },
              { value: "artist", label: "Artist" },
              { value: "length", label: "Length" },
            ]}
          />
        </div>
      )}

      <div className="nd-hair-t lg:mx-0">
        {!ready ? (
          <div className="p-8 text-center">
            <span className="nd-label">Opening library</span>
          </div>
        ) : tracks.length === 0 ? (
          <Empty
            title="Your library is empty"
            hint="Import your own audio files (MP3, WAV, FLAC, M4A, OGG). They stay on this device and play with the full NAADHA engine. Drag files here or use the button."
            action={<ImportButton label="Choose files" />}
          />
        ) : list.length === 0 ? (
          <Empty title="No matches" hint={`Nothing in your library matches “${q}”.`} />
        ) : (
          list.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              index={i}
              onPlay={() => void usePlayer.getState().playList(list.map(toRef), i)}
            />
          ))
        )}
        {importing && <div className="nd-label p-3 text-center !text-[var(--nd-accent)]">Reading {importing.name}</div>}
      </div>
    </div>
  );
}
