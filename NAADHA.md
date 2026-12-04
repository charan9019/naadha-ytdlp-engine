# NAADHA

A music app with its own audio engine, personal library, playlists and mini / full-screen player,
plus synchronized listening rooms. The synchronization engine is based on open-source Beatsync.

## Run it
    bun install
    bun dev        # starts client (http://localhost:3000) and server (http://localhost:8080)
Rooms need S3/R2 storage settings on the server (apps/server/.env.example).
For self-hosted S3 (MinIO etc.) also set S3_FORCE_PATH_STYLE=1.
The standalone player needs no server at all: your library is stored in the browser (IndexedDB).

## Pages
    /            Library: import, search, sort, play, shuffle
    /playlists   Playlists (and /playlists/<id>)
    /queue       Queue: reorder, remove, save as playlist
    /rooms       Create or join a listening room
    /room/<code> A synchronized room

## Architecture
    lib/audioContextManager.ts   ONE shared Web Audio graph (context, gain, mute, analyser)
    player/engine.ts             solo feeder into that graph
    store/global.tsx             room feeder into the same graph (clock sync, scheduled play)
    player/sources/              MusicSource interface. local.ts = your uploads.
                                 catalog.ts = where a LICENSED catalogue would plug in (nothing faked)
    player/library.ts, db.ts     IndexedDB library: tracks, playlists
    player/store.ts              queue, repeat, shuffle, volume, persistence, media keys
Only one feeder plays at a time: entering a room pauses solo playback; returning closes the room.

## Limits
- The library lives in this browser only (no accounts, no cross-device sync).
- Each file is fully decoded in memory; 300 MB per file limit.
- Titles come from file names ("Artist - Title.mp3"); ID3 tags are not read.
- Playlists cannot be reordered yet.
- Rooms: the "Load default tracks" button only works if the bucket has a default/ folder.

## Shortcuts (site)
Space play/pause, Left/Right seek, [ ] prev/next, Up/Down volume, M mute, S shuffle, R repeat,
F full screen, "," settings, ? keys. Rooms have their own set.

## Theme engine
Settings are saved in localStorage (naadha.theme.v1) and applied live as CSS variables.
Add a preset in theme/presets.ts.
