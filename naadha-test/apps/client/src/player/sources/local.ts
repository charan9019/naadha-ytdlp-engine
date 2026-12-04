import { db } from "../db";
import type { MusicSource, TrackMeta } from "../types";

/** The user's own uploaded files, stored in this browser. */
export const LOCAL_SOURCE_ID = "local";

export const localSource: MusicSource = {
  id: LOCAL_SOURCE_ID,
  name: "My uploads",
  async getTrack(id) {
    return (await db.getTrack(id)) ?? null;
  },
  async getAudio(id) {
    const blob = await db.getBlob(id);
    if (!blob) throw new Error("The audio file for this track is missing from your library");
    return blob.arrayBuffer();
  },
  async search(query) {
    const q = query.trim().toLowerCase();
    const all: TrackMeta[] = await db.allTracks();
    return all.filter((t) => `${t.title} ${t.artist} ${t.album ?? ""}`.toLowerCase().includes(q));
  },
};
