"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, formatTime } from "@/lib/utils";
import { useLibrary } from "@/player/library";
import { usePlayer } from "@/player/store";
import { refKey, type TrackMeta } from "@/player/types";
import { ListPlus, ListStart, ListMusic, ListX, MoreHorizontal, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Artwork } from "../room/Artwork";
import { ConfirmDialog, PromptDialog } from "./dialogs";
import { removeTrack, toRef } from "./actions";

function PlayingBars() {
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-label="Playing">
      {["animate-sound-wave-1", "animate-sound-wave-2", "animate-sound-wave-3"].map((a) => (
        <span key={a} className={cn("w-[2px] bg-[var(--nd-accent)]", a)} style={{ height: "60%" }} />
      ))}
    </span>
  );
}

export function TrackMenu({
  track,
  onPlay,
  playlistId,
}: {
  track: TrackMeta;
  onPlay: () => void;
  playlistId?: string;
}) {
  const playlists = useLibrary((s) => s.playlists);
  const [rename, setRename] = useState(false);
  const [del, setDel] = useState(false);
  const [newPl, setNewPl] = useState(false);
  const ref = toRef(track);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="nd-icon-btn !size-8 opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            aria-label={`Options for ${track.title}`}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onSelect={onPlay}>
            <Play className="size-3.5" /> Play
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => usePlayer.getState().playNext(ref)}>
            <ListStart className="size-3.5" /> Play next
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => usePlayer.getState().enqueue(ref)}>
            <ListPlus className="size-3.5" /> Add to queue
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <ListMusic className="size-3.5" /> Add to playlist
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-64 w-48 overflow-y-auto">
              <DropdownMenuItem onSelect={() => setNewPl(true)}>
                <Plus className="size-3.5" /> New playlist…
              </DropdownMenuItem>
              {playlists.length > 0 && <DropdownMenuSeparator />}
              {playlists.map((p) => (
                <DropdownMenuItem
                  key={p.id}
                  onSelect={() => void useLibrary.getState().addToPlaylist(p.id, [track.id])}
                >
                  <span className="truncate">{p.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setRename(true)}>
            <Pencil className="size-3.5" /> Rename…
          </DropdownMenuItem>
          {playlistId && (
            <DropdownMenuItem onSelect={() => void useLibrary.getState().removeFromPlaylist(playlistId, track.id)}>
              <ListX className="size-3.5" /> Remove from playlist
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setDel(true)} className="text-[var(--nd-bad)] focus:text-[var(--nd-bad)]">
            <Trash2 className="size-3.5" /> Delete from library…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PromptDialog
        open={rename}
        onOpenChange={setRename}
        title="Rename track"
        fields={[
          { key: "title", label: "Title", value: track.title },
          { key: "artist", label: "Artist", value: track.artist },
        ]}
        onSubmit={(v) => useLibrary.getState().renameTrack(track.id, { title: v.title, artist: v.artist })}
      />
      <PromptDialog
        open={newPl}
        onOpenChange={setNewPl}
        title="New playlist"
        submitLabel="Create"
        fields={[{ key: "name", label: "Name", value: "" }]}
        onSubmit={async (v) => {
          await useLibrary.getState().createPlaylist(v.name, [track.id]);
        }}
      />
      <ConfirmDialog
        open={del}
        onOpenChange={setDel}
        title="Delete this track?"
        description={`“${track.title}” will be removed from your library, all playlists and the queue. This cannot be undone.`}
        onConfirm={() => removeTrack(track)}
      />
    </>
  );
}

export function TrackRow({
  track,
  index,
  onPlay,
  playlistId,
}: {
  track: TrackMeta;
  index: number;
  onPlay: () => void;
  playlistId?: string;
}) {
  const cur = usePlayer((s) => s.queue[s.index]);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const active = !!cur && refKey(cur) === refKey(toRef(track));
  return (
    <div
      className="group relative flex items-center gap-3 border-b border-[var(--nd-line)] pr-1"
      style={{ minHeight: "var(--nd-row)" }}
    >
      {active && <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--nd-accent)]" />}
      <button
        type="button"
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 self-stretch py-1.5 pl-3 text-left"
        aria-label={`Play ${track.title}`}
      >
        <span className="grid w-6 shrink-0 place-items-center font-mono text-[11px] tabular-nums text-[var(--nd-text-faint)]">
          {active && isPlaying ? <PlayingBars /> : String(index + 1).padStart(2, "0")}
        </span>
        <Artwork seed={`${track.title}${track.artist}`} className="size-9 shrink-0" />
        <span className="min-w-0">
          <span className={cn("block truncate text-[13px] font-medium", active && "text-[var(--nd-accent)]")}>
            {track.title}
          </span>
          <span className="block truncate text-[11px] text-[var(--nd-text-dim)]">{track.artist}</span>
        </span>
      </button>
      <span className="hidden w-16 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--nd-text-faint)] sm:block">
        {formatTime(track.duration)}
      </span>
      <TrackMenu track={track} onPlay={onPlay} playlistId={playlistId} />
    </div>
  );
}
