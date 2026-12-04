import type { MusicSource } from "../types";

/**
 * FUTURE: licensed online catalogue.
 *
 * Nothing is implemented here on purpose: there is no fake catalogue and no scraping.
 * To add a licensed provider later, write an object that satisfies `MusicSource`:
 *   - getTrack(id)  -> metadata from the provider's API
 *   - getAudio(id)  -> fetch the licensed audio (use the provider's official stream/download endpoint)
 *   - search(query) -> provider search
 * then call `registerSource(provider)` in sources/index.ts. The queue, playlists, mini-player,
 * full-screen player and rooms all talk to `MusicSource`, so they need no changes.
 * Licensing, API keys and any proxying belong on the server, never in the browser bundle.
 */
export type CatalogSource = MusicSource & { readonly kind: "catalog" };
