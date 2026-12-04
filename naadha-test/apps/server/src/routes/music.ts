import { MUSIC_PROVIDER_MANAGER } from "@/managers/MusicProviderManager";
import { corsHeaders, jsonResponse } from "@/utils/responses";

/** Search YouTube through yt-dlp. */
export async function handleMusicSearch(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const query = url.searchParams.get("q")?.trim();
  if (!query) return jsonResponse({ error: "Missing search query (q)" }, 400);
  if (query.length > 200) return jsonResponse({ error: "Search query is too long" }, 400);

  try {
    const result = await MUSIC_PROVIDER_MANAGER.search(query, 0);
    const tracks = result.data.tracks.items.map((track) => ({
      id: track.id,
      title: track.title,
      artist: track.performer.name,
      duration: track.duration,
      thumbnail: track.album.image.large || track.album.image.thumbnail || "",
      source: "YouTube",
    }));
    return jsonResponse({ tracks });
  } catch (error) {
    console.error("Online music search failed:", error);
    return jsonResponse({ error: error instanceof Error ? error.message : "Online search failed" }, 502);
  }
}

/** Proxy the audio through yt-dlp so short-lived YouTube media URLs never reach the browser. */
export async function handleMusicAudio(req: Request): Promise<Response> {
  const trackUrl = new URL(req.url).searchParams.get("url");
  if (!trackUrl) return new Response("Missing YouTube URL", { status: 400, headers: corsHeaders });

  try {
    const body = await MUSIC_PROVIDER_MANAGER.streamAudio(trackUrl);
    return new Response(body, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/octet-stream",
        "Cache-Control": "no-store",
        "Accept-Ranges": "none",
      },
    });
  } catch (error) {
    console.error("Online audio stream failed:", error);
    return new Response(error instanceof Error ? error.message : "Could not stream this track", {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "text/plain" },
    });
  }
}
