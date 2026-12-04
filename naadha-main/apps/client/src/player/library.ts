"use client";
import { toast } from "sonner";
import { create } from "zustand";
import { audioContextManager } from "@/lib/audioContextManager";
import { db } from "./db";
import { LOCAL_SOURCE_ID } from "./sources/local";
import type { Playlist, TrackMeta } from "./types";

export const MAX_FILE_BYTES = 300 * 1024 * 1024;
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|weba)$/i;

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** "Artist - Title.mp3" -> { artist, title }. Anything else keeps the whole name as the title. */
export function parseName(fileName: string): { title: string; artist: string } {
  const base = fileName.replace(AUDIO_EXT, "").replace(/_/g, " ").trim();
  const m = base.match(/^(.{1,80}?)\s[-–—]\s(.+)$/);
  return m ? { artist: m[1].trim(), title: m[2].trim() } : { artist: "Unknown artist", title: base || "Untitled" };
}

interface LibraryState {
  ready: boolean;
  tracks: TrackMeta[];
  playlists: Playlist[];
  importing: { name: string; index: number; total: number } | null;
  storage: { used: number; quota: number } | null;
  load: () => Promise<void>;
  importFiles: (files: File[]) => Promise<TrackMeta[]>;
  renameTrack: (id: string, patch: { title: string; artist: string }) => Promise<void>;
  deleteTrack: (id: string) => Promise<void>;
  createPlaylist: (name: string, trackIds?: string[]) => Promise<Playlist>;
  renamePlaylist: (id: string, name: string) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  addToPlaylist: (playlistId: string, trackIds: string[]) => Promise<void>;
  removeFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  refreshStorage: () => Promise<void>;
}

export const useLibrary = create<LibraryState>((set, get) => ({
  ready: false,
  tracks: [],
  playlists: [],
  importing: null,
  storage: null,

  load: async () => {
    try {
      const [tracks, playlists] = await Promise.all([db.allTracks(), db.allPlaylists()]);
      set({
        tracks: tracks.sort((a, b) => b.addedAt - a.addedAt),
        playlists: playlists.sort((a, b) => b.updatedAt - a.updatedAt),
        ready: true,
      });
      void get().refreshStorage();
    } catch (e) {
      set({ ready: true });
      toast.error(e instanceof Error ? e.message : "Could not open your library");
    }
  },

  refreshStorage: async () => {
    try {
      const est = await navigator.storage?.estimate?.();
      if (est?.usage !== undefined && est.quota) set({ storage: { used: est.usage, quota: est.quota } });
    } catch {
      /* not supported */
    }
  },

  importFiles: async (files) => {
    const added: TrackMeta[] = [];
    // Ask the browser not to evict the library when disk is tight (ignored if unsupported)
    void navigator.storage?.persist?.();
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      set({ importing: { name: file.name, index: i + 1, total: files.length } });
      if (!(file.type.startsWith("audio/") || AUDIO_EXT.test(file.name))) {
        toast.error(`${file.name} is not an audio file`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name} is larger than ${Math.round(MAX_FILE_BYTES / 1048576)} MB`);
        continue;
      }
      if (get().tracks.some((t) => t.fileName === file.name && t.size === file.size)) {
        toast.message(`${file.name} is already in your library`);
        continue;
      }
      try {
        // Decoding proves the file is playable and gives the true duration.
        const buf = await audioContextManager.decodeAudioData(await file.arrayBuffer());
        const { title, artist } = parseName(file.name);
        const meta: TrackMeta = {
          id: uid(),
          sourceId: LOCAL_SOURCE_ID,
          title,
          artist,
          duration: buf.duration,
          size: file.size,
          mime: file.type || "audio/mpeg",
          fileName: file.name,
          addedAt: Date.now(),
        };
        await db.putTrack(meta, file);
        added.push(meta);
        set((s) => ({ tracks: [meta, ...s.tracks] }));
      } catch (e) {
        const full = e instanceof DOMException && e.name === "QuotaExceededError";
        toast.error(
          full
            ? "Your device is out of storage space"
            : `${file.name} could not be read. It may be corrupt or an unsupported format.`
        );
      }
    }
    set({ importing: null });
    if (added.length) toast.success(added.length === 1 ? `Added “${added[0].title}”` : `Added ${added.length} tracks`);
    void get().refreshStorage();
    return added;
  },

  renameTrack: async (id, patch) => {
    const t = get().tracks.find((x) => x.id === id);
    if (!t) return;
    const next = { ...t, title: patch.title.trim() || t.title, artist: patch.artist.trim() || "Unknown artist" };
    await db.updateTrack(next);
    set((s) => ({ tracks: s.tracks.map((x) => (x.id === id ? next : x)) }));
  },

  deleteTrack: async (id) => {
    await db.deleteTrack(id);
    const now = Date.now();
    const changed = get()
      .playlists.filter((p) => p.trackIds.includes(id))
      .map((p) => ({ ...p, trackIds: p.trackIds.filter((t) => t !== id), updatedAt: now }));
    await Promise.all(changed.map((p) => db.putPlaylist(p)));
    set((s) => ({
      tracks: s.tracks.filter((t) => t.id !== id),
      playlists: s.playlists.map((p) => changed.find((c) => c.id === p.id) ?? p),
    }));
    void get().refreshStorage();
  },

  createPlaylist: async (name, trackIds = []) => {
    const now = Date.now();
    const p: Playlist = { id: uid(), name: name.trim() || "New playlist", trackIds, createdAt: now, updatedAt: now };
    await db.putPlaylist(p);
    set((s) => ({ playlists: [p, ...s.playlists] }));
    return p;
  },

  renamePlaylist: async (id, name) => {
    const p = get().playlists.find((x) => x.id === id);
    if (!p || !name.trim()) return;
    const next = { ...p, name: name.trim(), updatedAt: Date.now() };
    await db.putPlaylist(next);
    set((s) => ({ playlists: s.playlists.map((x) => (x.id === id ? next : x)) }));
  },

  deletePlaylist: async (id) => {
    await db.deletePlaylist(id);
    set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) }));
  },

  addToPlaylist: async (playlistId, trackIds) => {
    const p = get().playlists.find((x) => x.id === playlistId);
    if (!p) return;
    const fresh = trackIds.filter((t) => !p.trackIds.includes(t));
    if (!fresh.length) {
      toast.message(`Already in “${p.name}”`);
      return;
    }
    const next = { ...p, trackIds: [...p.trackIds, ...fresh], updatedAt: Date.now() };
    await db.putPlaylist(next);
    set((s) => ({ playlists: s.playlists.map((x) => (x.id === playlistId ? next : x)) }));
    toast.success(`Added to “${p.name}”`);
  },

  removeFromPlaylist: async (playlistId, trackId) => {
    const p = get().playlists.find((x) => x.id === playlistId);
    if (!p) return;
    const next = { ...p, trackIds: p.trackIds.filter((t) => t !== trackId), updatedAt: Date.now() };
    await db.putPlaylist(next);
    set((s) => ({ playlists: s.playlists.map((x) => (x.id === playlistId ? next : x)) }));
  },
}));
