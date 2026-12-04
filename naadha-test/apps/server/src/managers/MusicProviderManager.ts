import { RawSearchResponseSchema, SearchParamsSchema, StreamResponseSchema } from "@beatsync/shared/";
import type { TrackType } from "@beatsync/shared/";
import type { z } from "zod";

type YtDlpEntry = {
  id?: string;
  title?: string;
  webpage_url?: string;
  original_url?: string;
  duration?: number | null;
  thumbnail?: string | null;
  thumbnails?: Array<{ url?: string }>;
  uploader?: string;
  channel?: string;
  uploader_url?: string;
  channel_url?: string;
  upload_date?: string;
  release_date?: string;
};

const PAGE_SIZE = 10;
const YT_DLP_EXECUTABLE = process.env.YT_DLP_PATH ?? "yt-dlp";

/**
 * Runs yt-dlp without a shell. Arguments are passed separately so search text
 * and URLs cannot be interpreted as shell commands.
 */
async function runYtDlp(args: string[]): Promise<string> {
  const processHandle = Bun.spawn([YT_DLP_EXECUTABLE, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(processHandle.stdout).text(),
    new Response(processHandle.stderr).text(),
    processHandle.exited,
  ]);

  if (exitCode !== 0) {
    const details = stderr.trim();
    throw new Error(details || `yt-dlp exited with code ${exitCode}`);
  }

  return stdout.trim();
}

/** Common flags for reliable, non-interactive server-side yt-dlp calls. */
function baseArgs(): string[] {
  return [
    "--ignore-config",
    "--no-warnings",
    "--no-progress",
    "--socket-timeout",
    "15",
    "--extractor-retries",
    "1",
    "--remote-components",
    "ejs:github",
    "--js-runtimes",
    "deno",
  ];
}

function getTrackUrl(entry: YtDlpEntry): string | null {
  if (entry.webpage_url && /^https:\/\/(www\.)?youtube\.com\//i.test(entry.webpage_url)) {
    return entry.webpage_url;
  }

  if (entry.original_url && /^https:\/\/(www\.)?youtube\.com\//i.test(entry.original_url)) {
    return entry.original_url;
  }

  if (entry.id && /^[\w-]{11}$/.test(entry.id)) {
    return `https://www.youtube.com/watch?v=${entry.id}`;
  }

  return null;
}

function toTrack(entry: YtDlpEntry): TrackType | null {
  const title = entry.title?.trim();
  const id = getTrackUrl(entry);

  if (!title || !id) return null;

  const artist = (entry.channel ?? entry.uploader ?? "Unknown artist").trim();
  const thumbnail =
    entry.thumbnail ??
    entry.thumbnails?.[entry.thumbnails.length - 1]?.url ??
    "";

  const releaseDate = entry.release_date ?? entry.upload_date ?? "";
  const year = releaseDate.length >= 4 ? releaseDate.slice(0, 4) : "";
  const duration = Math.max(0, Number(entry.duration) || 0);

  return {
    id,
    title,
    version: null,
    duration,
    track_number: 0,
    parental_warning: false,
    performer: { name: artist, id: 0 },
    album: {
      id: entry.channel_url ?? entry.uploader_url ?? artist,
      title: "YouTube",
      duration,
      parental_warning: false,
      release_date_original: year,
      image: { small: thumbnail, thumbnail, large: thumbnail },
      artists: [{ name: artist, id: 0, roles: ["Primary"] }],
    },
  };
}

function isSupportedYouTubeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowedHosts = new Set([
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "music.youtube.com",
      "youtu.be",
    ]);

    if (url.protocol !== "https:" || !allowedHosts.has(host)) return false;
    if (host === "youtu.be") return url.pathname.length > 1;

    return (
      url.pathname === "/watch" ||
      url.pathname.startsWith("/shorts/") ||
      url.pathname.startsWith("/live/")
    );
  } catch {
    return false;
  }
}

/** Server-side YouTube search and audio URL resolver powered by yt-dlp. */
export class MusicProviderManager {
  async search(query: string, offset = 0): Promise<z.infer<typeof RawSearchResponseSchema>> {
    try {
      const { q, offset: validOffset } = SearchParamsSchema.parse({ q: query, offset });
      const searchCount = Math.min(validOffset + PAGE_SIZE, 1000);
      const output = await runYtDlp([
        ...baseArgs(),
        "--dump-single-json",
        "--flat-playlist",
        "--skip-download",
        `ytsearch${searchCount}:${q}`,
      ]);

      const payload = JSON.parse(output) as { entries?: YtDlpEntry[] } | YtDlpEntry;
      const rows = Array.isArray((payload as { entries?: YtDlpEntry[] }).entries)
        ? (payload as { entries: YtDlpEntry[] }).entries
        : [payload as YtDlpEntry];

      const items = rows
        .map(toTrack)
        .filter((track): track is TrackType => track !== null);
      const page = items.slice(validOffset, validOffset + PAGE_SIZE);

      return RawSearchResponseSchema.parse({
        data: {
          tracks: {
            limit: PAGE_SIZE,
            offset: validOffset,
            total: items.length,
            items: page,
          },
        },
      });
    } catch (error) {
      throw new Error(`Search failed: ${error instanceof Error ? error.message : "Unknown error"}`, {
        cause: error,
      });
    }
  }

  /** Stream the extracted audio bytes directly; do not expose expiring YouTube media URLs. */
  async streamAudio(trackUrl: string): Promise<ReadableStream<Uint8Array>> {
    if (!isSupportedYouTubeUrl(trackUrl)) throw new Error("Invalid YouTube track URL");

    const processHandle = Bun.spawn([
      YT_DLP_EXECUTABLE,
      ...baseArgs(),
      "--no-playlist",
      "--format", "bestaudio[ext=m4a]/bestaudio/best",
      "--output", "-",
      trackUrl,
    ], { stdout: "pipe", stderr: "pipe" });

    // Drain stderr concurrently so yt-dlp cannot block when its pipe buffer fills.
    const stderrPromise = new Response(processHandle.stderr).text();
    const stdout = processHandle.stdout;
    const exitPromise = processHandle.exited;
    let completed = false;

    return new ReadableStream<Uint8Array>({
      async pull(controller) {
        const reader = stdout.getReader();
        try {
          const { value, done } = await reader.read();
          if (done) {
            const [code, stderr] = await Promise.all([exitPromise, stderrPromise]);
            completed = true;
            if (code !== 0) throw new Error(stderr.trim() || `yt-dlp exited with code ${code}`);
            controller.close();
          } else if (value) {
            controller.enqueue(value);
          }
        } catch (error) {
          controller.error(error);
        } finally {
          reader.releaseLock();
        }
      },
      async cancel() {
        if (!completed) processHandle.kill();
      },
    });
  }

  async stream(trackUrl: string) {
    try {
      if (!isSupportedYouTubeUrl(trackUrl)) {
        throw new Error("Invalid YouTube track URL");
      }

      const output = await runYtDlp([
        ...baseArgs(),
        "--no-playlist",
        "--format",
        "bestaudio[ext=m4a]/bestaudio/best",
        "--get-url",
        trackUrl,
      ]);

      const audioUrl = output
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => /^https?:\/\//i.test(line));

      if (!audioUrl) {
        throw new Error("yt-dlp did not return a playable audio URL");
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
