import { extractFileNameFromUrl, trimFileName } from "@/lib/utils";
import { useGlobalStore } from "@/store/global";

export const titleFromUrl = (url: string): string => {
  try {
    return trimFileName(extractFileNameFromUrl(url)) || "Untitled";
  } catch {
    return "Untitled";
  }
};

/** The track the room has selected (or the first one, before anything is chosen). */
export function useCurrentTrack() {
  const sources = useGlobalStore((s) => s.audioSources);
  const selected = useGlobalStore((s) => s.selectedAudioUrl);
  const current = sources.find((s) => s.source.url === selected) ?? sources[0] ?? null;
  return {
    url: current?.source.url ?? "",
    title: current ? titleFromUrl(current.source.url) : "",
    status: current?.status ?? "idle",
    index: current ? sources.findIndex((s) => s.source.url === current.source.url) : -1,
    count: sources.length,
  };
}

/** Small stable hash for generated artwork */
export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
