import type { Playlist, TrackMeta } from "./types";

/** Small IndexedDB wrapper. Audio blobs are kept apart from metadata so listing stays fast. */
const DB_NAME = "naadha-library";
const VERSION = 1;
type StoreName = "tracks" | "blobs" | "playlists";

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB is not available in this browser"));
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("tracks")) db.createObjectStore("tracks", { keyPath: "id" });
      if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs");
      if (!db.objectStoreNames.contains("playlists")) db.createObjectStore("playlists", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error("Could not open the library database"));
    };
  });
  return dbPromise;
}

async function run<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => IDBRequest<T> | void
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = fn(tx);
    let result: T;
    if (req) req.onsuccess = () => (result = req.result);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error ?? new Error("Database error"));
    tx.onabort = () => reject(tx.error ?? new Error("Database write was cancelled (storage may be full)"));
  });
}

export const db = {
  allTracks: () => run<TrackMeta[]>(["tracks"], "readonly", (tx) => tx.objectStore("tracks").getAll()),
  getTrack: (id: string) =>
    run<TrackMeta | undefined>(["tracks"], "readonly", (tx) => tx.objectStore("tracks").get(id)),
  getBlob: (id: string) => run<Blob | undefined>(["blobs"], "readonly", (tx) => tx.objectStore("blobs").get(id)),
  /** Writes the audio and its metadata in ONE transaction: either both exist or neither. */
  putTrack: (meta: TrackMeta, blob: Blob) =>
    run<void>(["tracks", "blobs"], "readwrite", (tx) => {
      tx.objectStore("blobs").put(blob, meta.id);
      tx.objectStore("tracks").put(meta);
    }),
  updateTrack: (meta: TrackMeta) => run<void>(["tracks"], "readwrite", (tx) => void tx.objectStore("tracks").put(meta)),
  deleteTrack: (id: string) =>
    run<void>(["tracks", "blobs"], "readwrite", (tx) => {
      tx.objectStore("tracks").delete(id);
      tx.objectStore("blobs").delete(id);
    }),
  allPlaylists: () => run<Playlist[]>(["playlists"], "readonly", (tx) => tx.objectStore("playlists").getAll()),
  putPlaylist: (p: Playlist) => run<void>(["playlists"], "readwrite", (tx) => void tx.objectStore("playlists").put(p)),
  deletePlaylist: (id: string) =>
    run<void>(["playlists"], "readwrite", (tx) => void tx.objectStore("playlists").delete(id)),
};
