# NAADHA end-to-end tests (real browsers, real audio)
Scripts drive real Chromium browsers against a running client + server and record what reaches
the audio output, so they test real playback, not only the UI.

Build the client for tests with test handles on:
    NEXT_PUBLIC_E2E=1 NEXT_PUBLIC_API_URL=http://localhost:8080 NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws next build
(Normal builds do NOT include the handles.)

Needs: node, ffmpeg (to make test MP3s), `npm i puppeteer-core @sparticuz/chromium s3rver`.
- s3.mjs / provider.mjs   local S3-style store and a stand-in provider (test doubles; use S3_FORCE_PATH_STYLE=1)
- solo1/solo2.mjs         standalone player: import, play, seek, queue, playlists, repeat, rooms hand-off, phone
- stage2/3/4, boundary    rooms: sync, permissions, repeat, shuffle, queue, reconnect, leave
- themes.mjs              all themes at phone, tablet and desktop sizes
Paths inside the scripts point at /home/claude/t. Edit them for your machine.
