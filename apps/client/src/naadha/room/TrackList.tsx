"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LoadDefaultTracksButton } from "@/components/LoadDefaultTracksButton";
import { cn, formatTime } from "@/lib/utils";
import { AudioSourceState, useCanMutate, useGlobalStore } from "@/store/global";
import { sendWSRequest } from "@/utils/ws";
import { ClientActionEnum } from "@beatsync/shared";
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
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertCircle, GripVertical, MoreHorizontal, Play, Trash2 } from "lucide-react";
import { Empty } from "../ui/kit";
import { titleFromUrl } from "./track";

function PlayingBars() {
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-label="Playing">
      {["animate-sound-wave-1", "animate-sound-wave-2", "animate-sound-wave-3"].map((a) => (
        <span key={a} className={cn("w-[2px] bg-[var(--nd-accent)]", a)} style={{ height: "60%" }} />
      ))}
    </span>
  );
}

function Row({ state, index }: { state: AudioSourceState; index: number }) {
  const canMutate = useCanMutate();
  const selectedUrl = useGlobalStore((s) => s.selectedAudioUrl);
  const isPlaying = useGlobalStore((s) => s.isPlaying);
  const getDuration = useGlobalStore((s) => s.getAudioDuration);
  const change = useGlobalStore((s) => s.changeAudioSource);
  const play = useGlobalStore((s) => s.broadcastPlay);
  const pause = useGlobalStore((s) => s.broadcastPause);
  const url = state.source.url;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: url,
    disabled: !canMutate,
  });

  const selected = selectedUrl === url;
  const live = selected && isPlaying;
  const loading = state.status === "loading";
  const error = state.status === "error";
  const pct = loading && state.totalBytes ? Math.min(100, ((state.loadedBytes ?? 0) / state.totalBytes) * 100) : 0;

  const activate = () => {
    if (!canMutate || loading || error) return;
    if (selected) (isPlaying ? pause : play)();
    else {
      change(url);
      play(0);
    }
  };
  const remove = () => {
    const socket = useGlobalStore.getState().socket;
    if (!socket) return;
    sendWSRequest({ ws: socket, request: { type: ClientActionEnum.enum.DELETE_AUDIO_SOURCES, urls: [url] } });
  };

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, height: "var(--nd-row)" }}
      className={cn(
        "group relative flex items-center gap-2 border-b border-[var(--nd-line)] pr-1",
        isDragging && "z-10 bg-[var(--nd-raised)] shadow-xl"
      )}
      {...attributes}
    >
      {selected && <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--nd-accent)]" />}
      <button
        type="button"
        {...listeners}
        disabled={!canMutate}
        aria-label="Drag to reorder"
        className={cn(
          "grid w-7 shrink-0 cursor-grab place-items-center self-stretch text-[var(--nd-text-faint)] active:cursor-grabbing",
          !canMutate && "cursor-default"
        )}
      >
        <span className="font-mono text-[11px] tabular-nums group-hover:hidden">
          {live ? <PlayingBars /> : String(index + 1).padStart(2, "0")}
        </span>
        {canMutate && <GripVertical className="hidden size-3.5 group-hover:block" />}
      </button>

      <button
        type="button"
        onClick={activate}
        disabled={!canMutate || loading || error}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-3 self-stretch text-left transition-colors",
          canMutate && !loading && !error ? "cursor-pointer" : "cursor-default",
          selected ? "text-[var(--nd-accent)]" : "text-[var(--nd-text)]"
        )}
      >
        <span className="truncate text-[13px] font-medium">{titleFromUrl(url)}</span>
        {loading && (
          <span className="nd-label shrink-0 text-[var(--nd-warn)]">
            Loading {pct > 0 ? `${Math.round(pct)}%` : ""}
          </span>
        )}
        {error && (
          <span className="nd-label flex shrink-0 items-center gap-1 text-[var(--nd-bad)]">
            <AlertCircle className="size-3" /> Failed
          </span>
        )}
      </button>

      <span className="w-12 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--nd-text-faint)]">
        {state.status === "loaded" ? formatTime(getDuration({ url })) : "--:--"}
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="nd-icon-btn !size-7 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
            aria-label="Track options"
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem
            disabled={!canMutate || loading || error}
            onSelect={() => {
              change(url);
              play(0);
            }}
          >
            <Play className="size-3.5" /> Play now
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!canMutate}
            onSelect={remove}
            className="text-[var(--nd-bad)] focus:text-[var(--nd-bad)]"
          >
            <Trash2 className="size-3.5" /> Remove from queue
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {loading && (
        <span
          className="absolute bottom-0 left-0 h-px bg-[var(--nd-accent)] transition-[width]"
          style={{ width: `${pct}%` }}
        />
      )}
    </div>
  );
}

export function TrackList() {
  const sources = useGlobalStore((s) => s.audioSources);
  const canMutate = useCanMutate();
  const reorder = useGlobalStore((s) => s.broadcastReorder);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  const onDragEnd = (e: DragEndEvent) => {
    if (!canMutate || !e.over || e.active.id === e.over.id) return;
    const from = sources.findIndex((s) => s.source.url === e.active.id);
    const to = sources.findIndex((s) => s.source.url === e.over!.id);
    if (from < 0 || to < 0) return;
    reorder(arrayMove(sources, from, to).map((s) => ({ url: s.source.url })));
  };

  if (sources.length === 0) {
    return (
      <Empty
        title="The queue is empty"
        hint={
          canMutate
            ? "Search for music, drop in an audio file, or load the sample tracks to begin."
            : "Waiting for a room admin to add music."
        }
        action={canMutate ? <LoadDefaultTracksButton /> : undefined}
      />
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={sources.map((s) => s.source.url)} strategy={verticalListSortingStrategy}>
        <div className="border-t border-[var(--nd-line)]">
          {sources.map((s, i) => (
            <Row key={s.source.url} state={s} index={i} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
