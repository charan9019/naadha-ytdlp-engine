"use client";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/player/library";
import { usePlayer } from "@/player/store";
import { ChevronLeft, Pencil, Play, Plus, Shuffle, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Artwork } from "../room/Artwork";
import { Empty } from "../ui/kit";
import { fmtTotal, toRef } from "./actions";
import { ConfirmDialog, PromptDialog } from "./dialogs";
import { TrackRow } from "./TrackRows";

export function PlaylistsView() {
  const playlists = useLibrary((s) => s.playlists);
  const tracks = useLibrary((s) => s.tracks);
  const [creating, setCreating] = useState(false);
  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-end justify-between gap-4 px-[var(--nd-pad)] pb-4 pt-6 lg:px-8">
        <div>
          <div className="nd-label mb-1">Collections</div>
          <h1 className="text-3xl font-semibold tracking-tight">Playlists</h1>
        </div>
        <button type="button" className="nd-btn nd-btn-primary" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" /> New playlist
        </button>
      </header>
      <div className="nd-hair-t">
        {playlists.length === 0 ? (
          <Empty
            title="No playlists yet"
            hint="Group tracks from your library into playlists. Use the ⋯ menu on any track and choose Add to playlist."
            action={
              <button type="button" className="nd-btn nd-btn-primary" onClick={() => setCreating(true)}>
                Create a playlist
              </button>
            }
          />
        ) : (
          playlists.map((p) => {
            const dur = p.trackIds.reduce((s, id) => s + (tracks.find((t) => t.id === id)?.duration ?? 0), 0);
            return (
              <Link
                key={p.id}
                href={`/playlists/${p.id}`}
                className="group flex items-center gap-4 border-b border-[var(--nd-line)] px-[var(--nd-pad)] py-3 transition-colors hover:bg-[rgb(var(--nd-text-rgb)/0.03)] lg:px-8"
              >
                <Artwork seed={p.name + p.id} className="size-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.name}</div>
                  <div className="nd-label mt-0.5 !text-[10px]">
                    {p.trackIds.length} {p.trackIds.length === 1 ? "track" : "tracks"} · {fmtTotal(dur)}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
      <PromptDialog
        open={creating}
        onOpenChange={setCreating}
        title="New playlist"
        submitLabel="Create"
        fields={[{ key: "name", label: "Name", value: "" }]}
        onSubmit={async (v) => {
          await useLibrary.getState().createPlaylist(v.name);
        }}
      />
    </div>
  );
}

export function PlaylistDetail({ id }: { id: string }) {
  const router = useRouter();
  const ready = useLibrary((s) => s.ready);
  const playlist = useLibrary((s) => s.playlists.find((p) => p.id === id));
  const all = useLibrary((s) => s.tracks);
  const [rename, setRename] = useState(false);
  const [del, setDel] = useState(false);
  const items = useMemo(
    () =>
      playlist
        ? playlist.trackIds.map((tid) => all.find((t) => t.id === tid)).filter((t): t is NonNullable<typeof t> => !!t)
        : [],
    [playlist, all]
  );

  if (!ready)
    return (
      <div className="p-8 text-center">
        <span className="nd-label">Opening library</span>
      </div>
    );
  if (!playlist)
    return (
      <Empty
        title="Playlist not found"
        hint="It may have been deleted."
        action={
          <Link href="/playlists" className="nd-btn nd-btn-primary">
            All playlists
          </Link>
        }
      />
    );

  const play = (shuffle: boolean, from = 0) => {
    const p = usePlayer.getState();
    if (shuffle !== p.shuffle && from === 0) p.toggleShuffle();
    void p.playList(items.map(toRef), shuffle ? Math.floor(Math.random() * items.length) : from);
  };
  const total = items.reduce((s, t) => s + t.duration, 0);

  return (
    <div className="min-h-full">
      <div className="px-[var(--nd-pad)] pt-4 lg:px-8">
        <Link href="/playlists" className="nd-label inline-flex items-center gap-1 hover:!text-[var(--nd-text)]">
          <ChevronLeft className="size-3" /> Playlists
        </Link>
      </div>
      <header className="flex flex-wrap items-end gap-5 px-[var(--nd-pad)] pb-5 pt-4 lg:px-8">
        <Artwork seed={playlist.name + playlist.id} className="size-28 shrink-0 sm:size-36" />
        <div className="min-w-0 flex-1">
          <div className="nd-label mb-1">Playlist</div>
          <h1 className="truncate text-3xl font-semibold tracking-tight">{playlist.name}</h1>
          <p className="mt-1.5 font-mono text-[11px] text-[var(--nd-text-dim)]">
            {items.length} {items.length === 1 ? "track" : "tracks"} · {fmtTotal(total)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="nd-btn nd-btn-primary"
              disabled={!items.length}
              onClick={() => play(false)}
            >
              <Play className="size-3.5" /> Play
            </button>
            <button type="button" className="nd-btn nd-btn-ghost" disabled={!items.length} onClick={() => play(true)}>
              <Shuffle className="size-3.5" /> Shuffle
            </button>
            <button type="button" className="nd-icon-btn" aria-label="Rename playlist" onClick={() => setRename(true)}>
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              className={cn("nd-icon-btn hover:!text-[var(--nd-bad)]")}
              aria-label="Delete playlist"
              onClick={() => setDel(true)}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <div className="nd-hair-t">
        {items.length === 0 ? (
          <Empty
            title="This playlist is empty"
            hint="Open your library, use the ⋯ menu on a track, and choose Add to playlist."
            action={
              <Link href="/" className="nd-btn nd-btn-primary">
                Open library
              </Link>
            }
          />
        ) : (
          items.map((t, i) => (
            <TrackRow key={t.id} track={t} index={i} playlistId={playlist.id} onPlay={() => play(false, i)} />
          ))
        )}
      </div>
      <PromptDialog
        open={rename}
        onOpenChange={setRename}
        title="Rename playlist"
        fields={[{ key: "name", label: "Name", value: playlist.name }]}
        onSubmit={(v) => useLibrary.getState().renamePlaylist(playlist.id, v.name)}
      />
      <ConfirmDialog
        open={del}
        onOpenChange={setDel}
        title="Delete this playlist?"
        description={`“${playlist.name}” will be deleted. Your tracks stay in the library.`}
        onConfirm={async () => {
          await useLibrary.getState().deletePlaylist(playlist.id);
          router.push("/playlists");
        }}
      />
    </div>
  );
}
