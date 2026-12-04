import { launch, check, sleep, peakRms, freq, results, tryClose, BASE } from "./lib.mjs";
import fs from "fs";

const A = await launch("A");
const p = A.page;
await p.goto(BASE + "/", { waitUntil: "networkidle2", timeout: 90000 });
await sleep(800);
await (await p.waitForSelector('input[aria-label="Import audio files"]')).uploadFile("/home/claude/t/audio/Track A 440Hz.mp3", "/home/claude/t/audio/Track B 660Hz.mp3", "/home/claude/t/audio/Track C 880Hz.mp3");
await sleep(3500);

const st = () => p.evaluate(() => {
  const s = window.__naadhaPlayer.getState();
  const lib = window.__naadhaLibrary.getState();
  const r = s.queue[s.index];
  const m = r && lib.tracks.find((t) => t.id === r.id);
  return { play: s.isPlaying, idx: s.index, n: s.queue.length, title: m?.title, repeat: s.repeat, pos: +s.getPosition().toFixed(1), tracks: lib.tracks.length, pls: lib.playlists.map((x) => [x.name, x.trackIds.length]) };
});
const refs = (titles) => p.evaluate((ts) => { const lib = window.__naadhaLibrary.getState(); return ts.map((t) => { const m = lib.tracks.find((x) => x.title === t); return { sourceId: m.sourceId, id: m.id }; }); }, titles);
const playQ = async (titles, i = 0, repeat = "off", shuffle = false) => {
  const r = await refs(titles);
  await p.evaluate(async (r, i, repeat, shuffle) => { const s = window.__naadhaPlayer; s.setState({ repeat, shuffle }); await s.getState().playList(r, i); }, r, i, repeat, shuffle);
  await sleep(900);
};
const seek = async (sec) => { await p.evaluate((s) => window.__naadhaPlayer.getState().seek(s), sec); await sleep(300); };
const dlgBtn = async (t) => { try { await dlgBtn0(t); } catch (e) { console.log('DLG DEBUG', JSON.stringify(await p.evaluate(() => ({ url: location.href, dialogs: [...document.querySelectorAll('[role="dialog"]')].map((d) => ({ st: d.getAttribute('data-state'), t: d.textContent.slice(0, 80) })), active: document.activeElement?.tagName, bodyPE: document.body.style.pointerEvents, top: (() => { const b = document.querySelector('button[aria-label="Delete playlist"]'); if (!b) return 'nobtn'; const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e ? e.tagName + ' ' + (e.getAttribute('aria-label') || e.className.toString().slice(0, 60)) : 'none'; })() }))));  await p.screenshot({ path: '/home/claude/t/dlg-fail.png' }); throw e; } };
const dlgBtn0 = async (t) => { await p.waitForFunction((t) => [...document.querySelectorAll('[role="dialog"] button')].some((b) => b.textContent.trim() === t), { timeout: 8000 }, t); await p.evaluate((t) => [...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.trim() === t).click(), t); };
const netlog = []; p.on('request', (r) => netlog.push('REQ ' + r.url().replace(BASE, '').slice(0, 70))); p.on('response', (r) => netlog.push(r.status() + ' ' + r.url().replace(BASE, '').slice(0, 70))); p.on('requestfailed', (r) => netlog.push('FAILED ' + r.url().replace(BASE, '').slice(0, 70) + ' ' + (r.failure()?.errorText || '')));
const nav = async (href) => {
  const sel = `nav[aria-label="Main"] a[href="${href}"]`;
  netlog.length = 0;
  await p.click(sel);
  const ok = await p.waitForFunction((h) => location.pathname === h, { timeout: 4000 }, href).then(() => true, () => false);
  if (!ok) {
    const bodyPE = await p.evaluate(() => ({ pe: document.body.style.pointerEvents, hidden: document.querySelectorAll("[aria-hidden=true]").length, focus: document.activeElement?.tagName }));
    await sleep(1200);
    await p.click(sel);
    const again = await p.waitForFunction((h) => location.pathname === h, { timeout: 4000 }, href).then(() => true, () => false);
    console.log("NAV: first real click failed; second real click after 1.2s", again ? "WORKED" : "also failed", JSON.stringify(bodyPE));
    if (again) { await sleep(900); return; }
    await p.evaluate((q) => document.querySelector(q).click(), sel);
    const ok2 = await p.waitForFunction((h) => location.pathname === h, { timeout: 8000 }, href).then(() => true, () => false);
    console.log("NAV: DOM click", ok2 ? "worked" : "ALSO did nothing", "| elements at point:", JSON.stringify(await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 4).map((e) => e.tagName + ":" + (e.getAttribute("aria-label") || e.getAttribute("role") || e.className.toString().slice(0, 40))); }, sel)));
    if (!ok2) throw new Error("navigation failed");
  }
  await sleep(900);
};
const hoverClick = async (sel) => { const e = await p.waitForSelector(sel, { timeout: 8000 }).catch(async (er) => { console.log('HC DEBUG', await p.evaluate(() => ({ url: location.href, labels: [...document.querySelectorAll('[aria-label]')].map((x) => x.getAttribute('aria-label')).slice(0, 25), dialogs: document.querySelectorAll('[role=dialog]').length }))); await p.screenshot({ path: '/home/claude/t/hc-fail.png' }); throw er; }); await e.hover(); await e.click(); };

// ---- End of song behaviour
await playQ(["Track C 880Hz", "Track B 660Hz"], 0);
await seek(4.6); await sleep(3200);
let s = await st();
check("Song ends -> next track starts automatically", s.play && s.title === "Track B 660Hz" && Math.abs((await freq(p)) - 660) < 40, JSON.stringify(s));
await playQ(["Track C 880Hz"], 0, "one");
await seek(4.6); await sleep(3200);
s = await st();
check("Repeat ONE: same song restarts after it ends", s.play && s.title === "Track C 880Hz" && s.pos < 3.5, JSON.stringify(s));
await playQ(["Track C 880Hz", "Track B 660Hz"], 1, "all");
await seek(8.6); await sleep(3500);
s = await st();
check("Repeat ALL: last song ends -> wraps to first", s.play && s.idx === 0 && s.title === "Track C 880Hz", JSON.stringify(s));
await playQ(["Track C 880Hz"], 0, "off");
await seek(4.6); await sleep(3200);
s = await st();
check("Repeat OFF: playback stops at the end of the queue", !s.play && (await peakRms(p, 400)) < 0.002, JSON.stringify(s));
await p.evaluate(() => window.__naadhaPlayer.getState().togglePlay()); await sleep(1500);
check("Play after the queue finished replays from the start", (await st()).play && (await st()).pos < 3);

// ---- Shuffle
await playQ(["Track A 440Hz", "Track B 660Hz", "Track C 880Hz"], 0, "off", true);
let same = 0; const seen = new Set();
for (let i = 0; i < 6; i++) { const b = (await st()).idx; await p.evaluate(() => window.__naadhaPlayer.getState().next()); await sleep(900); const a = (await st()).idx; seen.add(a); if (a === b) same++; }
check("Shuffle: next never repeats the same track and varies", same === 0 && seen.size >= 2, `distinct ${[...seen]}`);
await p.evaluate(() => window.__naadhaPlayer.setState({ shuffle: false }));

// ---- Queue operations
await playQ(["Track A 440Hz", "Track B 660Hz", "Track C 880Hz"], 0);
const c = await refs(["Track C 880Hz"]);
await p.evaluate((r) => window.__naadhaPlayer.getState().enqueue(r[0]), c);
check("Add to queue appends", (await st()).n === 4);
await p.evaluate((r) => window.__naadhaPlayer.getState().playNext(r[0]), c);
check("Play next inserts after current", (await st()).n === 5);
await p.evaluate(() => window.__naadhaPlayer.getState().moveItem(4, 1));
check("Reorder keeps the current track", (await st()).title === "Track A 440Hz");
await p.evaluate(() => window.__naadhaPlayer.getState().removeAt(1));
check("Remove from queue", (await st()).n === 4);
await p.evaluate(() => window.__naadhaPlayer.getState().removeAt(0));
await sleep(1200);
s = await st();
check("Removing the playing track moves on and keeps playing", s.play && s.n === 3, JSON.stringify(s));
await p.evaluate(() => window.__naadhaPlayer.getState().clearQueue()); await sleep(500);
check("Clear queue stops playback", !(await st()).play && (await st()).n === 0 && (await peakRms(p, 300)) < 0.002);

// ---- Playlists through the real UI
await nav("/playlists");
await (await p.waitForSelector("button::-p-text(New playlist)")).click(); await sleep(500);
await p.keyboard.type("Road trip");
await dlgBtn("Create"); await sleep(800);
check("Create playlist via UI", (await st()).pls.some((x) => x[0] === "Road trip"));
await nav("/");
await hoverClick('button[aria-label="Options for Track B 660Hz"]'); await sleep(400);
const sub = await p.waitForSelector('[role="menuitem"]::-p-text(Add to playlist)'); await sub.hover(); await sleep(500);
await (await p.waitForSelector('[role="menuitem"]::-p-text(Road trip)')).click(); await sleep(800);
check("Add track to playlist via menu", (await st()).pls.some((x) => x[0] === "Road trip" && x[1] === 1), JSON.stringify((await st()).pls));
await nav("/playlists");
await (await p.waitForSelector('a[href^="/playlists/"]')).click(); await p.waitForFunction(() => /^\/playlists\/.+/.test(location.pathname), { timeout: 45000 }); await sleep(900);
await (await p.waitForSelector("button::-p-text(Play)")).click(); await sleep(1500);
s = await st();
check("Play a playlist", s.play && s.title === "Track B 660Hz" && s.n === 1, JSON.stringify(s));
await (await p.waitForSelector('button[aria-label="Rename playlist"]')).click(); await sleep(500);
await p.keyboard.down("Control"); await p.keyboard.press("a"); await p.keyboard.up("Control"); await p.keyboard.type("Night drive");
await dlgBtn("Save"); await sleep(700);
check("Rename playlist", (await st()).pls.some((x) => x[0] === "Night drive"));
for (let k = 0; k < 3; k++) { await (await p.waitForSelector('button[aria-label="Delete playlist"]')).click(); await sleep(700); const d = await p.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map((x) => x.textContent.slice(0, 40))); console.log('delete click', k, JSON.stringify(d), 'history-len', await p.evaluate(() => history.length)); if (d.length) break; }
console.log('dialog btns', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].map((b) => JSON.stringify(b.textContent)))));
await dlgBtn("Delete"); await sleep(1000);
check("Delete playlist (tracks stay)", (await st()).pls.length === 0 && (await st()).tracks === 3 && /\/playlists$/.test(p.url()), p.url());

// ---- Rename + delete track
await nav("/");
await hoverClick('button[aria-label="Options for Track C 880Hz"]'); await sleep(300);
await (await p.waitForSelector('[role="menuitem"]::-p-text(Rename)')).click(); await sleep(500);
await p.keyboard.down("Control"); await p.keyboard.press("a"); await p.keyboard.up("Control"); await p.keyboard.type("Renamed C");
await dlgBtn("Save"); await sleep(700);
check("Rename a track", !!(await p.$('button[aria-label="Play Renamed C"]')));
await playQ(["Renamed C", "Track B 660Hz"], 0);
await hoverClick('button[aria-label="Options for Renamed C"]'); await sleep(300);
await (await p.waitForSelector('[role="menuitem"]::-p-text(Delete from library)')).click(); await sleep(500);
await dlgBtn("Delete"); await sleep(1500);
s = await st();
check("Delete playing track: removed from library and queue, playback moves on", s.tracks === 2 && s.n === 1 && s.title === "Track B 660Hz", JSON.stringify(s));

// ---- Restore after reload
await playQ(["Track A 440Hz", "Track B 660Hz"], 0);
await seek(5); await p.evaluate(() => window.__naadhaPlayer.getState().pause()); await sleep(1200);
await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForFunction(() => !!document.querySelector('[aria-label="Mini player"]'), { timeout: 30000 }); await sleep(1200);
s = await st();
check("After reload: queue, track and position are restored, paused", !s.play && s.title === "Track A 440Hz" && s.n === 2 && s.pos >= 4.5, JSON.stringify(s));
check("Mini-player is visible after reload", !!(await p.$('[aria-label="Mini player"]')));
await p.click('[aria-label="Mini player"] button[aria-label="Play"]'); await sleep(1500);
s = await st();
check("Play after reload resumes near the saved position", s.play && s.pos >= 5, JSON.stringify(s));

// ---- Rooms integration
await nav("/rooms");
check("Music keeps playing on the Rooms page", (await st()).play);
const code = await p.waitForSelector('input[aria-label^="Room code"]'); await code.type("808808");
await (await p.waitForSelector("button::-p-text(Join room)")).click();
await (await p.waitForSelector("button::-p-text(Enter room)", { timeout: 60000 })).click();
await p.waitForSelector('nav[aria-label="Panels"]', { timeout: 30000 }); await sleep(1500);
check("Entering a room pauses solo playback", !(await st()).play && (await peakRms(p, 400)) < 0.002);
await (await p.waitForSelector('button[role="tab"]::-p-text(My music)')).click(); await sleep(600);
await (await p.waitForSelector('button[aria-label="Add Track A 440Hz to room"]')).click(); await sleep(4500);
await (await p.waitForSelector('button[role="tab"]::-p-text(Queue)')).click(); await sleep(600);
const roomRows = await p.$$eval("span.truncate.text-\\[13px\\]", (e) => e.map((x) => x.textContent));
check("Track from my library is uploaded into the room queue", roomRows.some((x) => /Track A/.test(x)), JSON.stringify(roomRows));
await (await p.waitForSelector("button::-p-text(Track A 440Hz)")).click(); await sleep(4500);
check("Room plays that track with real audio (440 Hz)", (await peakRms(p, 500)) > 0.01 && Math.abs((await freq(p)) - 440) < 40, "freq " + await freq(p));
await p.evaluate(() => [...document.querySelectorAll('nav[aria-label="Panels"] [aria-label="Leave room"]')][0].click()); await sleep(600);
await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].find((x) => x.textContent.trim() === "Leave").click()); await sleep(2500);
check("Leaving the room returns to Rooms", /\/rooms$/.test(p.url()), p.url());
check("Room audio is silent after leaving (cleanup)", (await peakRms(p, 600)) < 0.002);
await nav("/");
await p.click('button[aria-label="Play Track B 660Hz"]'); await sleep(1800);
check("Solo plays again after a room, with the right audio (660 Hz)", (await st()).play && Math.abs((await freq(p)) - 660) < 40, "freq " + await freq(p));

// ---- Mobile
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
for (const path of ["/", "/playlists", "/queue", "/rooms"]) {
  await p.goto(BASE + path, { waitUntil: "domcontentloaded" }); await sleep(1500);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`Phone layout ${path}: no horizontal overflow`, !ov);
}
await p.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1500);
await p.waitForSelector('button[aria-label="Play Track A 440Hz"]', { timeout: 20000 });
await p.evaluate(() => document.querySelector('button[aria-label="Play Track A 440Hz"]').click()); await sleep(1500);
await p.screenshot({ path: "/home/claude/t/solo-phone.png" });
await p.evaluate(() => document.querySelector('[aria-label="Mini player"] button[aria-label="Open full-screen player"]').click()); await sleep(900);
await p.screenshot({ path: "/home/claude/t/solo-phone-full.png" });
check("Phone: full-screen player opens", !!(await p.$('[aria-label="Full-screen player"][role="dialog"]')));

fs.writeFileSync("/tmp/solo2.json", JSON.stringify(results));
console.log("ERR", JSON.stringify(A.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate|Failed to load resource/.test(e))));
await tryClose(A.browser);
process.exit(0);
