import { setup2, check, sleep, peakRms, clickLabel, title, playLabel, seekTo, clickTrack, uploadTracks, results, tryClose, freq } from "./lib.mjs";
import fs from "fs";
const { A, B } = await setup2(String(100000 + Math.floor(Math.random() * 899999)));
const a = A.page, b = B.page;
const S = (p) => p.evaluate(() => { const s = window.__naadhaStore.getState(); const i = s.audioSources.findIndex((x) => x.source.url === s.selectedAudioUrl); return { idx: i, n: s.audioSources.length, play: s.isPlaying, repeat: s.repeatMode, perm: s.playbackControlsPermissions, ws: s.socket?.readyState, synced: s.isSynced, admin: !!s.currentUser?.isAdmin, pos: +s.getCurrentTrackPosition().toFixed(1) }; });

// 1. Permissions: default admin-only
const sb = await S(b);
check("Default permission is ADMIN_ONLY", sb.perm === "ADMIN_ONLY", sb.perm);
check("B is not admin, A is admin", !sb.admin && (await S(a)).admin);
check("B Play button disabled for non-admin", (await b.$eval('button[aria-label="Play"]', (e) => e.disabled)) === true);
await b.keyboard.press(" "); await sleep(800);
check("B pressing Space does nothing", !(await S(a)).play);
// 2. Switch to Everyone
await (await a.waitForSelector('[role="radio"]::-p-text(Everyone)')).click(); await sleep(1000);
check("Permission change reaches B", (await S(b)).perm === "EVERYONE");
check("B Play button enabled after Everyone", (await b.$eval('button[aria-label="Play"]', (e) => e.disabled)) === false);
// B starts playback itself
await clickTrack(b, "Track C 880Hz"); await sleep(3500);
const sa = await S(a), sbb = await S(b);
check("Non-admin (Everyone mode) can start a track; A plays too", sa.play && sbb.play && sa.idx === 2 && (await peakRms(a, 400)) > 0.01 && (await peakRms(b, 400)) > 0.01, JSON.stringify({ a: sa.idx, b: sbb.idx }));
// back to admin-only
await (await a.waitForSelector('[role="radio"]::-p-text(Admins)')).click(); await sleep(800);

// 3. End-of-track: REPEAT ALL (default) -> C ends, goes to A
const gotoEnd = async () => { await seekTo(a, 0.8); await sleep(500); };
check("Repeat default is 'all'", (await S(a)).repeat === "all");
await gotoEnd(); await sleep(4500);
let x = await S(a), y = await S(b);
check("Repeat ALL: after last track ends, queue wraps to first track on both", x.idx === 0 && y.idx === 0 && x.play && y.play, `A idx ${x.idx} play ${x.play} | B idx ${y.idx} play ${y.play}`);
await sleep(2500);
x = await S(a); y = await S(b);
check("Wrapped track keeps playing (not cut)", x.play && y.play && x.idx === 0 && Math.abs(x.pos - y.pos) < 1, JSON.stringify({ a: x.pos, b: y.pos }));

// 4. REPEAT ONE
await clickTrack(a, "Track C 880Hz"); await sleep(3500);
await a.$eval('button[aria-label^="Repeat"]', (e) => e.click()); await sleep(300);
check("Repeat button cycles to 'one'", (await S(a)).repeat === "one");
await gotoEnd(); await sleep(4500);
x = await S(a); y = await S(b);
check("Repeat ONE: same track restarts on both after it ends", x.idx === 2 && y.idx === 2 && x.play && y.play && x.pos < 4, `A ${JSON.stringify(x)} B idx ${y.idx} play ${y.play}`);

// 5. REPEAT OFF at last track -> stops
await a.$eval('button[aria-label^="Repeat"]', (e) => e.click()); await sleep(300);
check("Repeat button cycles to 'off'", (await S(a)).repeat === "off");
await gotoEnd(); await sleep(4500);
x = await S(a); y = await S(b);
check("Repeat OFF: playback stops at end of queue on both", !x.play && !y.play && (await peakRms(a, 400)) < 0.002 && (await peakRms(b, 400)) < 0.002, `A play ${x.play} B play ${y.play}`);
await a.$eval('button[aria-label^="Repeat"]', (e) => e.click()); // back to all
await sleep(300);

// 6. SHUFFLE: next never repeats the same track
await clickTrack(a, "Track A 440Hz"); await sleep(3500);
await clickLabel(a, "Shuffle");
let same = 0, seen = new Set();
for (let i = 0; i < 4; i++) { const before = (await S(a)).idx; await clickLabel(a, "Next track"); await sleep(3200); const after = (await S(a)).idx; seen.add(after); if (after === before) same++; }
check("Shuffle: Next never picks the same track", same === 0, `distinct ${[...seen]}`);
check("Shuffle: Previous disabled", (await a.$eval('button[aria-label="Previous track"]', (e) => e.disabled)) === true);
await clickLabel(a, "Shuffle");

// 7. QUEUE: remove then add
const rows = () => a.$$eval("span.truncate.text-\\[13px\\]", (e) => e.length);
const bRows = () => b.$$eval("span.truncate.text-\\[13px\\]", (e) => e.length);
await clickLabel(a, "Pause"); await sleep(800);
const menus = await a.$$('button[aria-label="Track options"]');
await menus[2].evaluate((e) => e.click()); await sleep(400);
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
