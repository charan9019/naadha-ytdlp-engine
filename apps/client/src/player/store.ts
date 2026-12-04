"use client";
import { toast } from "sonner";
import { create } from "zustand";
import { audioContextManager } from "@/lib/audioContextManager";
import { useGlobalStore } from "@/store/global";
import { soloEngine } from "./engine";
import { useLibrary } from "./library";
import { refKey, type TrackRef } from "./types";
import { LOCAL_SOURCE_ID } from "./sources/local";

export type RepeatMode = "off" | "all" | "one";
const KEY = "naadha.player.v1";

interface PlayerState {
  queue: TrackRef[];
  index: number;
  isPlaying: boolean;
  isLoading: boolean;
  hasStarted: boolean;
  error: string | null;
  repeat: RepeatMode;
  shuffle: boolean;
  volume: number;
  muted: boolean;
  fullOpen: boolean;
  restoredPos: number;
  history: number[];
  // actions
  init: () => void;
  playList: (refs: TrackRef[], start: number) => Promise<void>;
  playIndex: (i: number, offset?: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  pause: () => void;
  next: (auto?: boolean) => Promise<void>;
  prev: () => Promise<void>;
  seek: (sec: number) => Promise<void>;
  enqueue: (ref: TrackRef) => void;
  playNext: (ref: TrackRef) => void;
  removeAt: (i: number) => void;
  moveItem: (from: number, to: number) => void;
  clearQueue: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  cycleRepeat: () => void;
  toggleShuffle: () => void;
  setFull: (open: boolean) => void;
  reconcile: (validLocalIds: Set<string>) => void;
  getPosition: () => number;
}

/** Rooms and solo share one audio graph, so make sure the Room feeder is silent before solo plays. */
function silenceRoom() {
  const g = useGlobalStore.getState();
  if (g.isPlaying || g.socket) g.resetStore();
}

let inited = false;

export const usePlayer = create<PlayerState>((set, get) => {
  const applyVolume = () => {
    const { volume, muted } = get();
    audioContextManager.setMasterGain(volume, 0.03);
    audioContextManager.setMuted(muted);
  };

  const prefetchNeighbour = () => {
    const { queue, index } = get();
    const n = queue[index + 1];
    if (n) soloEngine.prefetch(n);
  };

  const persist = () => {
    if (typeof localStorage === "undefined") return;
    const s = get();
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          queue: s.queue,
          index: s.index,
          repeat: s.repeat,
          shuffle: s.shuffle,
          volume: s.volume,
          muted: s.muted,
          pos: s.getPosition(),
        })
      );
    } catch {
      /* storage full or blocked */
    }
  };

  return {
    queue: [],
    index: -1,
    isPlaying: false,
    isLoading: false,
    hasStarted: false,
    error: null,
    repeat: "off",
    shuffle: false,
    volume: 0.85,
    muted: false,
    fullOpen: false,
    restoredPos: 0,
    history: [],

    init: () => {
      if (inited || typeof window === "undefined") return;
      inited = true;
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const p = JSON.parse(raw);
          set({
            queue: Array.isArray(p.queue) ? p.queue.filter((r: TrackRef) => r?.id && r?.sourceId) : [],
            index: typeof p.index === "number" ? p.index : -1,
            repeat: ["off", "all", "one"].includes(p.repeat) ? p.repeat : "off",
            shuffle: !!p.shuffle,
            volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : 0.85,
            muted: !!p.muted,
            restoredPos: typeof p.pos === "number" ? p.pos : 0,
          });
        }
      } catch {
        /* ignore a corrupt saved state */
      }
      soloEngine.onEnded = () => void get().next(true);
      window.addEventListener("pagehide", persist);
      document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && persist());
      let t: ReturnType<typeof setTimeout> | undefined;
      usePlayer.subscribe(() => {
        clearTimeout(t);
        t = setTimeout(persist, 500);
      });
      bindMediaSession();
    },

    getPosition: () => {
      const { queue, index, restoredPos } = get();
      const ref = queue[index];
      if (ref && soloEngine.key === refKey(ref)) return soloEngine.position();
      return restoredPos;
    },

    playList: async (refs, start) => {
      if (!refs.length) return;
      set({ queue: refs, history: [] });
      await get().playIndex(Math.min(Math.max(0, start), refs.length - 1));
    },

    playIndex: async (i, offset = 0) => {
      const ref = get().queue[i];
      if (!ref) return;
      silenceRoom();
      set({ index: i, isLoading: true, error: null, hasStarted: true, restoredPos: offset });
      applyVolume();
      try {
        const ok = await soloEngine.start(ref, offset);
        if (!ok) return; // a newer request took over
        set({ isPlaying: true, isLoading: false });
        prefetchNeighbour();
        updatePosition();
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Could not play this track";
        set({ isPlaying: false, isLoading: false, error: msg });
        toast.error(msg);
      }
    },

    togglePlay: async () => {
      const s = get();
      if (s.isPlaying) return s.pause();
      if (!s.queue.length) return;
      const i = s.index >= 0 ? s.index : 0;
      const ref = s.queue[i];
      const offset = soloEngine.key === refKey(ref) ? soloEngine.position() : s.restoredPos;
      await s.playIndex(i, offset);
    },

    pause: () => {
      soloEngine.pause();
      set({ isPlaying: false, restoredPos: soloEngine.position() });
      updatePosition();
    },

    next: async (auto = false) => {
      const { queue, index, repeat, shuffle, history } = get();
      if (!queue.length) return;
      if (auto && repeat === "one") return get().playIndex(index, 0);
      let n = index + 1;
      if (shuffle && queue.length > 1) {
        do n = Math.floor(Math.random() * queue.length);
        while (n === index);
      }
      if (n >= queue.length) {
        if (repeat === "all") n = 0;
        else {
          if (auto) {
            // finished the queue: stop on the last track, ready to replay
            soloEngine.stop();
            set({ isPlaying: false, restoredPos: 0 });
          }
          return;
        }
      }
      set({ history: [...history.slice(-50), index] });
      await get().playIndex(n, 0);
    },

    prev: async () => {
      const { queue, index, repeat, history } = get();
      if (!queue.length) return;
      if (get().getPosition() > 3) return get().seek(0);
      if (history.length) {
        const h = [...history];
        const p = h.pop() as number;
        set({ history: h });
        return get().playIndex(Math.min(p, queue.length - 1), 0);
      }
      const p = index > 0 ? index - 1 : repeat === "all" ? queue.length - 1 : 0;
      await get().playIndex(p, 0);
    },

    seek: async (sec) => {
      const { queue, index, isPlaying } = get();
      const ref = queue[index];
      if (!ref) return;
      const meta = useLibrary.getState().tracks.find((t) => t.id === ref.id);
      const dur = soloEngine.key === refKey(ref) ? soloEngine.duration : (meta?.duration ?? 0);
      const to = Math.min(Math.max(0, sec), Math.max(0, dur - 0.1));
      if (isPlaying) await get().playIndex(index, to);
      else {
        soloEngine.setOffset(to, refKey(ref), dur);
        set({ restoredPos: to });
      }
      updatePosition();
    },

    enqueue: (ref) => {
      const { queue, index } = get();
      set({ queue: [...queue, ref], index: index < 0 ? 0 : index });
      toast.success("Added to queue");
    },

    playNext: (ref) => {
      const { queue, index } = get();
      const q = [...queue];
      q.splice(index + 1, 0, ref);
      set({ queue: q, index: index < 0 ? 0 : index });
      toast.success("Will play next");
    },

    removeAt: (i) => {
      const { queue, index, isPlaying } = get();
      if (i < 0 || i >= queue.length) return;
      const q = queue.filter((_, k) => k !== i);
      if (i < index) return set({ queue: q, index: index - 1 });
      if (i > index) return set({ queue: q });
      // removing the current track
      if (!q.length) {
        soloEngine.stop();
        return set({ queue: q, index: -1, isPlaying: false, restoredPos: 0 });
      }
      const ni = Math.min(i, q.length - 1);
      set({ queue: q, index: ni, restoredPos: 0 });
      if (isPlaying) void get().playIndex(ni, 0);
      else soloEngine.stop();
    },

    moveItem: (from, to) => {
      const { queue, index } = get();
      if (from === to || from < 0 || to < 0 || from >= queue.length || to >= queue.length) return;
      const q = [...queue];
      const [m] = q.splice(from, 1);
      q.splice(to, 0, m);
      let ni = index;
      if (index === from) ni = to;
      else if (from < index && to >= index) ni = index - 1;
      else if (from > index && to <= index) ni = index + 1;
      set({ queue: q, index: ni });
    },

    clearQueue: () => {
      soloEngine.stop();
      set({ queue: [], index: -1, isPlaying: false, restoredPos: 0, history: [] });
    },

    setVolume: (v) => {
      set({ volume: Math.min(1, Math.max(0, v)), muted: false });
      applyVolume();
    },
    toggleMute: () => {
      set({ muted: !get().muted });
      applyVolume();
    },
    cycleRepeat: () => set({ repeat: get().repeat === "off" ? "all" : get().repeat === "all" ? "one" : "off" }),
    toggleShuffle: () => set({ shuffle: !get().shuffle }),
    setFull: (open) => set({ fullOpen: open }),

    reconcile: (valid) => {
      const { queue, index } = get();
      const keep = queue.map((r) => r.sourceId !== LOCAL_SOURCE_ID || valid.has(r.id));
      if (keep.every(Boolean)) return;
      const q = queue.filter((_, i) => keep[i]);
      const removedBefore = keep.slice(0, Math.max(0, index)).filter((k) => !k).length;
      const curGone = index >= 0 && !keep[index];
      if (curGone) soloEngine.stop();
      set({
        queue: q,
        index: q.length ? Math.min(Math.max(0, index - removedBefore), q.length - 1) : -1,
        isPlaying: curGone ? false : get().isPlaying,
      });
    },
  };
});

/** Lock-screen and media-key controls. */
function bindMediaSession() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  const ms = navigator.mediaSession;
  const act = (name: MediaSessionAction, fn: (d: MediaSessionActionDetails) => void) => {
    try {
      ms.setActionHandler(name, fn);
    } catch {
      /* unsupported action */
    }
  };
  act("play", () => {
    if (!usePlayer.getState().isPlaying) void usePlayer.getState().togglePlay();
  });
  act("pause", () => usePlayer.getState().pause());
  act("nexttrack", () => void usePlayer.getState().next());
  act("previoustrack", () => void usePlayer.getState().prev());
  act("seekto", (d) => {
    if (typeof d.seekTime === "number") void usePlayer.getState().seek(d.seekTime);
  });
  const sync = () => {
    const s = usePlayer.getState();
    const ref = s.queue[s.index];
    const meta = ref && useLibrary.getState().tracks.find((t) => t.id === ref.id);
    if (!meta) {
      ms.metadata = null;
      return;
    }
    if (typeof MediaMetadata !== "undefined")
      ms.metadata = new MediaMetadata({ title: meta.title, artist: meta.artist, album: "NAADHA" });
    ms.playbackState = s.isPlaying ? "playing" : "paused";
  };
  usePlayer.subscribe(sync);
  useLibrary.subscribe(sync);
}

function updatePosition() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  const s = usePlayer.getState();
  const ref = s.queue[s.index];
  const meta = ref && useLibrary.getState().tracks.find((t) => t.id === ref.id);
  if (!meta) return;
  try {
    navigator.mediaSession.setPositionState({
      duration: meta.duration,
      position: Math.min(meta.duration, s.getPosition()),
      playbackRate: 1,
    });
  } catch {
    /* invalid state while loading */
  }
}

/** Stop solo audio and forget the engine's buffers for a deleted track. */
export function onTrackDeleted(ref: TrackRef) {
  soloEngine.forget(ref);
  const s = usePlayer.getState();
  const cur = s.queue[s.index];
  if (cur && refKey(cur) === refKey(ref)) soloEngine.stop();
}

// Test handle for end-to-end tests (development, or builds made with NEXT_PUBLIC_E2E=1 only).
if (typeof window !== "undefined" && (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_E2E === "1")) {
  (window as unknown as Record<string, unknown>).__naadhaPlayer = usePlayer;
  (window as unknown as Record<string, unknown>).__naadhaLibrary = useLibrary;
}
