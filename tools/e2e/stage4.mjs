import { setup2, check, sleep, peakRms, clickLabel, title, playLabel, seekTo, clickTrack, uploadTracks, results, tryClose, freq } from "./lib.mjs";
import fs from "fs";
const { A, B } = await setup2(String(100000 + Math.floor(Math.random() * 899999)));
const a = A.page, b = B.page;
const S = (p) => p.evaluate(() => { const s = window.__naadhaStore.getState(); const i = s.audioSources.findIndex((x) => x.source.url === s.selectedAudioUrl); return { idx: i, n: s.audioSources.length, play: s.isPlaying, repeat: s.repeatMode, perm: s.playbackControlsPermissions, ws: s.socket?.readyState, synced: s.isSynced, admin: !!s.currentUser?.isAdmin, pos: +s.getCurrentTrackPosition().toFixed(1) }; });

// 7. QUEUE: remove then add
const rows = () => a.$$eval("span.truncate.text-\\[13px\\]", (e) => e.length);
const bRows = () => b.$$eval("span.truncate.text-\\[13px\\]", (e) => e.length);
await clickTrack(a, "Track A 440Hz"); await sleep(3000);
await clickLabel(a, "Pause"); await sleep(800);
const menus = await a.$$('button[aria-label="Track options"]');
await menus[2].hover(); await menus[2].click(); await sleep(500);
await (await a.waitForSelector('[role="menuitem"]::-p-text(Remove from queue)')).click(); await sleep(1500);
check("Remove track: queue 3 -> 2 on A and B", (await rows()) === 2 && (await bRows()) === 2, `A ${await rows()} B ${await bRows()}`);
await uploadTracks(a, ["Track C 880Hz"]); await sleep(2500);
check("Add track: queue 2 -> 3 on A and B", (await rows()) === 3 && (await bRows()) === 3, `A ${await rows()} B ${await bRows()}`);

// 8. RECONNECT: drop B's socket
await clickTrack(a, "Track A 440Hz"); await sleep(3500);
await b.evaluate(() => window.__naadhaStore.getState().socket.close());
await sleep(500);
const dropped = await S(b);
await sleep(9000);
const back = await S(b), aa = await S(a);
check("B reconnects automatically after its socket drops", back.ws === 1 && back.synced, JSON.stringify({ droppedWs: dropped.ws, back }));
check("After reconnect B is playing the same track as A", back.play && back.idx === aa.idx && Math.abs(back.pos - aa.pos) < 1.5, `A ${aa.pos}s B ${back.pos}s`);
check("After reconnect B still hears audio", (await peakRms(b, 500)) > 0.01);
check("After reconnect B is still non-admin and queue intact", !back.admin && back.n === 3);

// 9. LEAVE: B leaves while audio is playing
await clickLabel(b, "Leave room"); await sleep(600);
await (await b.waitForSelector("button::-p-text(Leave)")).click(); await sleep(2500);
const url = b.url();
check("Leave navigates back to the lobby", /\/rooms$/.test(url), url);
const leftRms = await peakRms(b, 600);
check("Audio stops on B after leaving the room (cleanup)", leftRms < 0.002, "rms " + leftRms.toFixed(4));
check("A keeps playing after B leaves", (await peakRms(a, 500)) > 0.01);

fs.writeFileSync("/tmp/s3.json", JSON.stringify({ results, A: A.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate/.test(e)), B: B.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate/.test(e)) }, null, 1));
console.log("ERR A", JSON.stringify(A.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate/.test(e))));
console.log("ERR B", JSON.stringify(B.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate/.test(e))));
await tryClose(A.browser); await tryClose(B.browser); process.exit(0);
