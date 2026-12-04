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
  tiny_url?: string;
  url?: string;
  media_url?: string;
  songid?: string;
  e_songid?: string;
  year?: string | number;
};

const DEFAULT_JIOSAAVN_API_URL = "https://saavnapi-nine.vercel.app";

/** Server-side adapter for the unofficial JioSaavn API used by Find Music. */
export class MusicProviderManager {
  private readonly providerUrl: string;

  constructor() {
    this.providerUrl = (process.env.JIOSAAVN_API_URL || DEFAULT_JIOSAAVN_API_URL).replace(/\/$/, "");
  }

  private async request(path: "/result/" | "/song/", query: string): Promise<unknown> {
    const url = new URL(path, this.providerUrl);
    url.searchParams.set("query", query);

    const response = await fetch(url, {
      signal: AbortSignal.timeout(15_000),
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`JioSaavn API returned HTTP ${response.status}`);
    }

    const payload: unknown = await response.json();
    if (
      payload &&
      typeof payload === "object" &&
      "status" in payload &&
      (payload as { status?: unknown }).status === false
    ) {
      const message =
        "error" in payload && typeof (payload as { error?: unknown }).error === "string"
          ? (payload as { error: string }).error
          : "JioSaavn could not find the requested song";
      throw new Error(message);
    }

    return payload;
  }

  private toTrack(song: JioSaavnSong): TrackType | null {
    const title = (song.title || song.song || "").trim();
    const id = (song.perma_url || song.tiny_url || "").trim();
    if (!title || !id) return null;

    const artist = (song.singers || song.primary_artists || "Unknown artist").trim();
    const image = (song.image_url || song.image || "").replace(/150x150/g, "500x500");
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
      const payload = await this.request("/result/", q);

      let rows: unknown[] = [];
      if (Array.isArray(payload)) {
        rows = payload;
      } else if (payload && typeof payload === "object") {
        const data = payload as { songs?: { data?: unknown[] }; data?: unknown[] };
        if (Array.isArray(data.songs?.data)) rows = data.songs.data;
        else if (Array.isArray(data.data)) rows = data.data;
        else rows = [payload];
      }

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
      if (!/^https:\/\/www\.jiosaavn\.com\/song\//i.test(trackUrl)) {
        throw new Error("Invalid JioSaavn track URL");
      }

      // The upstream project exposes song details through /song/?query=<song URL>.
      const payload = await this.request("/song/", trackUrl);
      const song = (Array.isArray(payload) ? payload[0] : payload) as JioSaavnSong | null;
      const audioUrl = song?.url || song?.media_url;

      if (!audioUrl || !/^https?:\/\//i.test(audioUrl)) {
        throw new Error("JioSaavn did not return a playable audio URL");
      }

      return StreamResponseSchema.parse({ success: true, data: { url: audioUrl } });
    } catch (error) {
      throw new Error(`Stream lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`, {
        cause: error,
      });
    }
  }
}

export const MUSIC_PROVIDER_MANAGER = new MusicProviderManager();
