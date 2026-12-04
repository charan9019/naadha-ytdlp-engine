"use client";
import { uploadAudioFile } from "@/lib/api";
import { formatTime } from "@/lib/utils";
import { db } from "@/player/db";
import { useLibrary } from "@/player/library";
import { useCanMutate } from "@/store/global";
import { useRoomStore } from "@/store/room";
import type { TrackMeta } from "@/player/types";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Artwork } from "./Artwork";
import { Empty } from "../ui/kit";

/** Share a track from your personal library with the room (uploads it to the room's storage). */
export function MyMusicPicker() {
  const tracks = useLibrary((s) => s.tracks);
  const ready = useLibrary((s) => s.ready);
  const canMutate = useCanMutate();
  const roomId = useRoomStore((s) => s.roomId);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!useLibrary.getState().ready) void useLibrary.getState().load();
  }, []);

  const add = async (t: TrackMeta) => {
    setBusy(t.id);
    try {
      const blob = await db.getBlob(t.id);
      if (!blob) throw new Error("missing file");
      await uploadAudioFile({ file: new File([blob], t.fileName, { type: t.mime }), roomId });
      toast.success(`Added “${t.title}” to the room`);
    } catch {
      toast.error(`Could not add “${t.title}” to the room`);
    } finally {
      setBusy(null);
    }
  };

  if (!ready)
    return (
      <div className="p-6 text-center">
        <span className="nd-label">Opening library</span>
      </div>
    );
  if (!tracks.length)
    return (
      <Empty
        title="Your library is empty"
        hint="Import music on the main site first, then share it here."
        action={
          <Link href="/" className="nd-btn nd-btn-primary">
            Open library
          </Link>
        }
      />
    );
  return (
    <div>
      {!canMutate && (
        <p className="px-[var(--nd-pad)] py-2 text-[11px] text-[var(--nd-text-faint)]">
          Only admins can add music in this room.
        </p>
      )}
      {tracks.map((t) => (
        <div key={t.id} className="flex items-center gap-3 border-b border-[var(--nd-line)] px-[var(--nd-pad)] py-2">
          <Artwork seed={`${t.title}${t.artist}`} className="size-9 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{t.title}</div>
            <div className="truncate text-[11px] text-[var(--nd-text-dim)]">
              {t.artist} · {formatTime(t.duration)}
            </div>
          </div>
          <button
            type="button"
            className="nd-btn nd-btn-ghost !h-8"
            disabled={!canMutate || busy !== null}
            onClick={() => add(t)}
            aria-label={`Add ${t.title} to room`}
          >
            <Plus className="size-3.5" /> {busy === t.id ? "Adding" : "Add"}
          </button>
        </div>
      ))}
    </div>
  );
}
