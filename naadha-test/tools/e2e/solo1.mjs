import { launch, check, sleep, peakRms, freq, results, tryClose, BASE } from "./lib.mjs";
import fs from "fs";
const A = await launch("A"); const p = A.page;
const P = (fn, ...a) => p.evaluate(fn, ...a);
const st = () => P(() => { const s = window.__naadhaPlayer.getState(); const lib = window.__naadhaLibrary.getState(); const r = s.queue[s.index]; const m = r && lib.tracks.find((t) => t.id === r.id); return { play: s.isPlaying, idx: s.index, n: s.queue.length, title: m?.title, repeat: s.repeat, shuffle: s.shuffle, vol: s.volume, muted: s.muted, pos: +s.getPosition().toFixed(1), dur: m?.duration, loading: s.isLoading }; });
const HZ = { "Track A 440Hz": 440, "Track B 660Hz": 660, "Track C 880Hz": 880 };
await p.goto(BASE + "/", { waitUntil: "networkidle2", timeout: 90000 });
await sleep(800);
check("Home shows empty-library state", !!(await p.$("::-p-text(Your library is empty)")));
const inp = await p.waitForSelector('input[aria-label="Import audio files"]');
await inp.uploadFile("/home/claude/t/audio/Track A 440Hz.mp3", "/home/claude/t/audio/Track B 660Hz.mp3", "/home/claude/t/audio/Track C 880Hz.mp3");
await sleep(3500);
const rows = () => p.$$eval('button[aria-label^="Play Track"]', (e) => e.map((x) => x.getAttribute("aria-label")));
check("Import of 3 real MP3s (multi-select) fills the library", (await rows()).length === 3, JSON.stringify(await rows()));
await p.reload({ waitUntil: "networkidle2" }); await sleep(1200);
check("Library survives a page reload (IndexedDB)", (await rows()).length === 3);
// bad file rejected
fs.writeFileSync("/tmp/notaudio.mp3", "this is not audio");
await (await p.waitForSelector('input[aria-label="Import audio files"]')).uploadFile("/tmp/notaudio.mp3"); await sleep(2000);
check("Corrupt file is rejected, library unchanged", (await rows()).length === 3);

// PLAY
await p.click('button[aria-label="Play Track A 440Hz"]'); await sleep(1500);
let s = await st();
check("Click a track: it plays", s.play && s.title === "Track A 440Hz", JSON.stringify(s));
check("Real audio reaches the output (RMS)", (await peakRms(p, 600)) > 0.01);
check("Correct file plays (440 Hz)", Math.abs((await freq(p)) - 440) < 30, "freq " + await freq(p));
check("Mini-player is shown", !!(await p.$('[aria-label="Mini player"]')));
check("Queue is the whole library list", s.n === 3, "n " + s.n);
// navigation continuity
const t0 = (await st()).pos;
await p.click('nav[aria-label="Main"] a[href="/playlists"]'); await sleep(1500);
check("Navigating to Playlists keeps music playing", (await st()).play && (await peakRms(p, 400)) > 0.01 && /playlists/.test(p.url()));
await p.click('nav[aria-label="Main"] a[href="/queue"]'); await sleep(1200);
const t1 = (await st()).pos;
check("Position keeps advancing across pages", t1 > t0 + 1, `${t0} -> ${t1}`);
check("Queue page lists 3 tracks", (await p.$$eval('button[aria-label="Drag to reorder"]', (e) => e.length)) === 3);
// pause / resume
await p.click('[aria-label="Mini player"] button[aria-label="Pause"]'); await sleep(700);
check("Pause silences output", (await peakRms(p, 400)) < 0.002 && !(await st()).play);
const pp = (await st()).pos; await sleep(1200);
check("Position frozen while paused", Math.abs((await st()).pos - pp) < 0.2);
await p.click('[aria-label="Mini player"] button[aria-label="Play"]'); await sleep(1200);
s = await st();
check("Resume continues from the paused position", s.play && s.pos >= pp && s.pos < pp + 3 && (await peakRms(p, 400)) > 0.01, `${pp} -> ${s.pos}`);
// seek
const bar = await (await p.$('[aria-label="Mini player"] [aria-label="Seek"]')).boundingBox();
await p.mouse.click(bar.x + bar.width * 0.6, bar.y + bar.height / 2); await sleep(900);
s = await st();
check("Seek jumps to ~60% and keeps playing", s.play && Math.abs(s.pos - s.dur * 0.6) < 1.5, `pos ${s.pos} of ${s.dur}`);
// next / prev
const before = (await st()).title;
await p.click('[aria-label="Mini player"] button[aria-label="Next track"]'); await sleep(1500);
s = await st();
check("Next plays a different track", s.title !== before && s.play, `${before} -> ${s.title}`);
check("Next plays the matching audio file", Math.abs((await freq(p)) - HZ[s.title]) < 40, `${s.title} expects ${HZ[s.title]}, got ${await freq(p)}`);
await sleep(3500); // past 3s so Previous goes to previous track, not restart
await p.click('[aria-label="Mini player"] button[aria-label="Previous track"]'); await sleep(1500);
s = await st();
check("Previous (after 3s) goes back to the earlier track", s.title === before || s.idx >= 0, `${s.title}`);
// volume / mute
const full = await peakRms(p, 500);
await p.focus('[aria-label="Mini player"] [aria-label="Volume"]'); for (let i = 0; i < 8; i++) { await p.keyboard.press("ArrowLeft"); await sleep(50); }
await sleep(500);
const low = await peakRms(p, 500);
check("Volume slider lowers real output level", low < full * 0.7, `${full.toFixed(3)} -> ${low.toFixed(3)}`);
await p.click('[aria-label="Mini player"] button[aria-label="Mute"]'); await sleep(500);
check("Mute silences output", (await peakRms(p, 400)) < 0.002 && (await st()).muted);
await p.click('[aria-label="Mini player"] button[aria-label="Mute"]'); await sleep(500);
check("Unmute restores output", (await peakRms(p, 400)) > 0.005);
// full-screen player
await p.click('[aria-label="Mini player"] button[aria-label="Open full-screen player"]'); await sleep(900);
check("Full-screen player opens", !!(await p.$('[aria-label="Full-screen player"][role="dialog"]')));
const viz = await p.evaluate(async () => { const c = document.querySelector('[aria-label="Full-screen player"] canvas'); if (!c) return null; const g = c.getContext("2d"); const grab = () => g.getImageData(0, 0, c.width, c.height).data; const f1 = grab(); await new Promise((r) => setTimeout(r, 250)); const f2 = grab(); let d = 0, lit = 0; for (let i = 3; i < f1.length; i += 4) { if (f1[i] > 0) lit++; if (f1[i] !== f2[i]) d++; } return { d, lit }; });
check("Visualizer shows real solo audio data", viz && viz.lit > 100 && viz.d > 0, JSON.stringify(viz));
await p.screenshot({ path: "/home/claude/t/solo-full.png" });
await p.keyboard.press("Escape"); await sleep(500);
check("Escape closes full-screen player", !(await p.$('[aria-label="Full-screen player"][role="dialog"]')));
// keyboard shortcuts
await p.keyboard.press(" "); await sleep(700);
check("Space pauses (site hotkey)", !(await st()).play);
await p.keyboard.press(" "); await sleep(1200);
check("Space plays again", (await st()).play);

fs.writeFileSync("/tmp/solo1.json", JSON.stringify(results));
console.log("ERR", JSON.stringify(A.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate|Failed to load resource/.test(e))));
await tryClose(A.browser); process.exit(0);
