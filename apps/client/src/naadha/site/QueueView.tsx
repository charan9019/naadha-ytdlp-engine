"use client";
import { cn, formatTime } from "@/lib/utils";
import { useLibrary } from "@/player/library";
import { usePlayer } from "@/player/store";
import { refKey } from "@/player/types";
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ListMusic, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Artwork } from "../room/Artwork";
import { Empty } from "../ui/kit";
import { PromptDialog } from "./dialogs";

function Item({ id, i }: { id: string; i: number }) {
  const ref = usePlayer((s) => s.queue[i]);
  const current = usePlayer((s) => s.index === i);
  const playing = usePlayer((s) => s.isPlaying);
  const meta = useLibrary((s) => s.tracks.find((t) => t.id === ref?.id));
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  if (!ref) return null;
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      className={cn(
        "group relative flex items-center gap-2 border-b border-[var(--nd-line)] pr-1",
        isDragging && "z-10 bg-[var(--nd-raised)] shadow-xl"
      )}
    >
      {current && <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--nd-accent)]" />}
      <button
        type="button"
        {...listeners}
        aria-label="Drag to reorder"
        className="grid w-8 shrink-0 cursor-grab place-items-center self-stretch text-[var(--nd-text-faint)] active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={() => void usePlayer.getState().playIndex(i, 0)}
        className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left"
      >
        <Artwork seed={`${meta?.title ?? ""}${meta?.artist ?? ""}`} className="size-9 shrink-0" />
        <span className="min-w-0">
          <span className={cn("block truncate text-[13px] font-medium", current && "text-[var(--nd-accent)]")}>
            {meta?.title ?? "Unavailable track"}
          </span>
          <span className="block truncate text-[11px] text-[var(--nd-text-dim)]">
            {meta?.artist ?? refKey(ref)}
            {current && playing ? " · playing" : ""}
          </span>
        </span>
      </button>
      <span className="hidden w-14 shrink-0 text-right font-mono text-[11px] text-[var(--nd-text-faint)] sm:block">
        {meta ? formatTime(meta.duration) : ""}
      </span>
      <button
        type="button"
        className="nd-icon-btn !size-8"
        aria-label="Remove from queue"
        onClick={() => usePlayer.getState().removeAt(i)}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function QueueView() {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const [save, setSave] = useState(false);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );
  const ids = queue.map((r, i) => `${i}:${refKey(r)}`);
  const onEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    usePlayer.getState().moveItem(ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)));
  };
  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-end justify-between gap-4 px-[var(--nd-pad)] pb-4 pt-6 lg:px-8">
        <div>
          <div className="nd-label mb-1">Playback</div>
          <h1 className="text-3xl font-semibold tracking-tight">Queue</h1>
          <p className="mt-1.5 font-mono text-[11px] text-[var(--nd-text-dim)]">
            {queue.length} {queue.length === 1 ? "track" : "tracks"}
            {index >= 0 && queue.length ? ` · playing ${index + 1} of ${queue.length}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="nd-btn nd-btn-ghost" disabled={!queue.length} onClick={() => setSave(true)}>
            <ListMusic className="size-3.5" /> Save as playlist
          </button>
          <button
            type="button"
            className="nd-btn nd-btn-ghost"
            disabled={!queue.length}
            onClick={() => usePlayer.getState().clearQueue()}
          >
            Clear
          </button>
        </div>
      </header>
      <div className="nd-hair-t">
        {queue.length === 0 ? (
          <Empty
            title="The queue is empty"
            hint="Play something from your library, or use Add to queue on any track."
            action={
              <Link href="/" className="nd-btn nd-btn-primary">
                Open library
              </Link>
            }
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={onEnd}
          >
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              {queue.map((_, i) => (
                <Item key={ids[i]} id={ids[i]} i={i} />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>
      <PromptDialog
        open={save}
        onOpenChange={setSave}
        title="Save queue as playlist"
        submitLabel="Save"
        fields={[{ key: "name", label: "Name", value: "My queue" }]}
        onSubmit={async (v) => {
          await useLibrary.getState().createPlaylist(
            v.name,
            queue.filter((r) => r.sourceId === "local").map((r) => r.id)
          );
        }}
      />
    </div>
  );
}
