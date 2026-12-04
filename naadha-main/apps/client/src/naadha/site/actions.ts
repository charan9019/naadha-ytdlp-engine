import { onTrackDeleted, usePlayer } from "@/player/store";
import { useLibrary } from "@/player/library";
import { LOCAL_SOURCE_ID } from "@/player/sources/local";
import type { TrackMeta, TrackRef } from "@/player/types";

export const toRef = (t: TrackMeta): TrackRef => ({ sourceId: t.sourceId, id: t.id });

/** Delete from the library AND make sure the player lets go of it. */
export async function removeTrack(t: TrackMeta) {
  onTrackDeleted(toRef(t));
  await useLibrary.getState().deleteTrack(t.id);
  usePlayer.getState().reconcile(new Set(useLibrary.getState().tracks.map((x) => x.id)));
}

export const fmtBytes = (n: number) =>
  n > 1073741824
    ? `${(n / 1073741824).toFixed(1)} GB`
    : n > 1048576
      ? `${(n / 1048576).toFixed(1)} MB`
      : `${Math.max(1, Math.round(n / 1024))} KB`;
export const fmtTotal = (s: number) => {
  if (s < 60) return `${Math.round(s)} sec`;
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
};
export { LOCAL_SOURCE_ID };
