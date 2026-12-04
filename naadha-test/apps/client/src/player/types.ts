/** One playable track. Metadata only; the audio itself is fetched through its source. */
export interface TrackMeta {
  id: string;
  sourceId: string; // "local" today; a licensed catalogue gets its own id later
  title: string;
  artist: string;
  album?: string;
  duration: number; // seconds
  size: number; // bytes
  mime: string;
  fileName: string;
  addedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

/** A pointer to a track in some source. The queue stores these, not copies of the audio. */
export interface TrackRef {
  sourceId: string;
  id: string;
}

export const refKey = (r: TrackRef) => `${r.sourceId}:${r.id}`;

/**
 * A place music can come from. The player never talks to storage directly, only to a source.
 * `LocalLibrarySource` implements this with the user's own uploads.
 * A licensed online catalogue would implement the same interface (see sources/catalog.ts),
 * so the player, queue, playlists and rooms keep working unchanged.
 */
export interface MusicSource {
  readonly id: string;
  readonly name: string;
  getTrack(id: string): Promise<TrackMeta | null>;
  /** Raw encoded audio (mp3, flac, ...) ready for decodeAudioData. */
  getAudio(id: string): Promise<ArrayBuffer>;
  /** Optional: sources that can search (a catalogue) implement this. */
  search?(query: string): Promise<TrackMeta[]>;
}
