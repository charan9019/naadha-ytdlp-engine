import type { MusicSource, TrackMeta } from "../types";
import { getApiUrl } from "@/lib/urls";

const apiUrl = () => getApiUrl() || "http://localhost:8080";
const SOURCE_ID = "youtube";
const metadata = new Map<string, TrackMeta>();

type SearchTrack = { id: string; title: string; artist: string; duration: number; thumbnail: string };

export const youtubeSource: MusicSource = {
  id: SOURCE_ID,
  name: "YouTube",

  async search(query) {
    const response = await fetch(`${apiUrl()}/music/search?q=${encodeURIComponent(query)}`, { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `YouTube search failed (${response.status})`);

    return (payload.tracks as SearchTrack[]).map((track) => {
      const meta: TrackMeta = {
        id: track.id,
        sourceId: SOURCE_ID,
        title: track.title,
        artist: track.artist,
        duration: Number(track.duration) || 0,
        size: 0,
        mime: "audio/mp4",
        fileName: `${track.title} - ${track.artist}`,
        addedAt: Date.now(),
      };
      metadata.set(meta.id, meta);
      return meta;
    });
  },

  async getTrack(id) {
    return metadata.get(id) ?? null;
  },

  async getAudio(id) {
    // Queue state is persisted in the browser; allow a previously queued YouTube URL to play
    // after a refresh even though its in-memory search metadata cache has been cleared.
    const response = await fetch(`${apiUrl()}/music/audio?url=${encodeURIComponent(id)}`, { cache: "no-store" });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || `YouTube audio request failed (${response.status})`);
    }
    const data = await response.arrayBuffer();
    if (!data.byteLength) throw new Error("YouTube returned an empty audio stream");
    return data;
  },
};
