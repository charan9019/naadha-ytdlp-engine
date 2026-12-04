import { setup2, check, sleep, peakRms, clickTrack, seekTo, tryClose } from "./lib.mjs";
const { A, B } = await setup2(String(100000 + Math.floor(Math.random() * 899999)));
const a = A.page, b = B.page;
const S = (p) => p.evaluate(() => { const s = window.__naadhaStore.getState(); const i = s.audioSources.findIndex((x) => x.source.url === s.selectedAudioUrl); return { idx: i, play: s.isPlaying, pos: +s.getCurrentTrackPosition().toFixed(1), ws: s.socket?.readyState, synced: s.isSynced }; });
let ok = 0, n = 3;
for (let r = 0; r < n; r++) {
  await clickTrack(a, "Track C 880Hz"); await sleep(3000);
  await seekTo(a, 0.6); await sleep(700);                       // ~3.6s of 6s
  await sleep(1300);                                              // ~1s before the end
  await b.evaluate(() => window.__naadhaStore.getState().socket.close());  // drop B right at the boundary
  await sleep(11000);
  const x = await S(a), y = await S(b);
  const same = y.ws === 1 && y.synced && y.play === x.play && y.idx === x.idx && Math.abs(y.pos - x.pos) < 2;
  const hears = x.play ? (await peakRms(b, 500)) > 0.01 : true;
  console.log(`round ${r + 1}: A ${JSON.stringify(x)} | B ${JSON.stringify(y)} | follows ${same} hears ${hears}`);
  if (same && hears) ok++;
}
check("Reconnect right at a track boundary: B rejoins and follows the room (3 rounds)", ok === n, `${ok}/${n}`);
await tryClose(A.browser); await tryClose(B.browser); process.exit(0);
