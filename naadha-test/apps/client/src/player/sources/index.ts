import type { MusicSource, TrackRef } from "../types";
import { localSource } from "./local";
import { youtubeSource } from "./youtube";

const sources = new Map<string, MusicSource>([[localSource.id, localSource], [youtubeSource.id, youtubeSource]]);

export const registerSource = (s: MusicSource) => void sources.set(s.id, s);
export const getSource = (id: string): MusicSource => {
  const s = sources.get(id);
  if (!s) throw new Error(`Unknown music source: ${id}`);
  return s;
};
export const listSources = () => [...sources.values()];
export const resolveTrack = async (ref: TrackRef) => getSource(ref.sourceId).getTrack(ref.id);
export { localSource, youtubeSource };
