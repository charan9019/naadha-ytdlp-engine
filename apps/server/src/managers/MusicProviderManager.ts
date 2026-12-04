import { RawSearchResponseSchema, SearchParamsSchema, StreamResponseSchema } from "@beatsync/shared/";
import type { TrackType } from "@beatsync/shared/";
import type { z } from "zod";

type JioSaavnSong = {
  title?: string;
  song?: string;
  singers?: string;
  primary_artists?: string;
  album?: string;
  album_url?: string;
  duration?: string | number;
  image?: string;
  image_url?: string;
  perma_url?: string;
  url?: string;
  media_url?: string;
  songid?: string;
  e_songid?: string;
  year?: string | number;
  id?: string;
};

/** Server-side adapter for the unofficial JioSaavn API used by Find Music. */
export class MusicProviderManager {
  private readonly providerUrl: string;

  constructor() {
    this.providerUrl = (process.env.JIOSAAVN_API_URL || "https://saavnapi-nine.vercel.app").replace(/\/$/, "");
  }

  private async requestSong(query: string): Promise<unknown> {
    const url = new URL("/result/", this.providerUrl);
    url.searchParams.set("query", query);
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`JioSaavn API returned HTTP ${response.status}`);
    return response.json();
  }

  private toTrack(song: JioSaavnSong): TrackType | null {
    const title = (song.title || song.song || "").trim();
    const id = song.perma_url?.trim();
    if (!title || !id) return null;

    const artist = (song.singers || song.primary_artists || "Unknown artist").trim();
    const image = (song.image_url || song.image || "").replace("150x150", "500x500");
    const duration = Math.max(0, Number(song.duration) || 0);
    const albumTitle = (song.album || "Single").trim();
    const year = String(song.year || "");

    return {
      id,
      title,
      version: null,
      duration,
      track_number: 0,
      parental_warning: false,
      performer: { name: artist, id: 0 },
      album: {
        id: song.album_url || albumTitle,
        title: albumTitle,
        duration,
        parental_warning: false,
        release_date_original: year,
        image: { small: image, thumbnail: image, large: image },
        artists: artist.split(",").map((name) => ({ name: name.trim(), id: 0, roles: ["Primary"] })),
      },
    };
  }

  async search(query: string, offset = 0): Promise<z.infer<typeof RawSearchResponseSchema>> {
    try {
      const { q, offset: validOffset } = SearchParamsSchema.parse({ q: query, offset });
      const payload = await this.requestSong(q);
      const rows = Array.isArray(payload) ? payload : payload ? [payload] : [];
      const items = rows
        .map((row) => this.toTrack((row || {}) as JioSaavnSong))
        .filter((track): track is TrackType => track !== null);
      const pageSize = 10;
      const page = items.slice(validOffset, validOffset + pageSize);

      return RawSearchResponseSchema.parse({
        data: { tracks: { limit: pageSize, offset: validOffset, total: items.length, items: page } },
      });
    } catch (error) {
      throw new Error(`Search failed: ${error instanceof Error ? error.message : "Unknown error"}`, { cause: error });
    }
  }

  async stream(trackUrl: string) {
    try {
      if (!trackUrl.startsWith("https://www.jiosaavn.com/song/")) {
        throw new Error("Invalid JioSaavn track URL");
      }
      const payload = await this.requestSong(trackUrl);
      const song = (Array.isArray(payload) ? payload[0] : payload) as JioSaavnSong | null;
      const audioUrl = song?.media_url || song?.url;
      if (!audioUrl || !/^https?:\/\//i.test(audioUrl)) {
        throw new Error("JioSaavn did not return a playable audio URL");
      }
      return StreamResponseSchema.parse({ success: true, data: { url: audioUrl } });
    } catch (error) {
      throw new Error(`Stream lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`, { cause: error });
    }
  }
}

export const MUSIC_PROVIDER_MANAGER = new MusicProviderManager();
