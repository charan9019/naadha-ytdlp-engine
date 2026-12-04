import { setup2, check, sleep, rms, peakRms, clickLabel, title, clock, secs, playLabel, freq, seekTo, clickTrack, results, tryClose } from "./lib.mjs";
import fs from "fs";
const { A, B } = await setup2("666666");
const a = A.page, b = B.page;
check("B joined, queue synced to late joiner", (await b.$$eval("span.truncate.text-\\[13px\\]", (e) => e.length)) === 3);
check("B is not admin (no crown)", !(await b.$('[aria-label="Admin"]')));
check("B play button disabled (permission)", await b.$eval('button[aria-label="Play"]', (e) => e.disabled).catch(() => "none") === true);
check("Silent before play (A,B)", (await peakRms(a, 400)) < 0.001 && (await peakRms(b, 400)) < 0.001);

// PLAY track A
await clickTrack(a, "Track A 440Hz");
await sleep(6000);
const ra = await peakRms(a, 600), rb = await peakRms(b, 600);
check("A hears real audio after play", ra > 0.01, "rms " + ra.toFixed(4));
check("B hears real audio after A's play", rb > 0.01, "rms " + rb.toFixed(4));
check("A plays the 440Hz file", Math.abs((await freq(a)) - 440) < 30, "freq " + await freq(a));
check("B plays the same 440Hz file", Math.abs((await freq(b)) - 440) < 30, "freq " + await freq(b));
check("Stage title same on both", (await title(a)) === (await title(b)), (await title(a)) + " | " + (await title(b)));
const sa = await a.evaluate(() => window.__starts.slice(-1)[0]), sb = await b.evaluate(() => window.__starts.slice(-1)[0]);
const skew = Math.abs(sa.wallStart - sb.wallStart);
check("Scheduled start times agree across clients (<60ms)", skew < 60, `skew ${skew.toFixed(1)} ms; offsets A ${sa.offset.toFixed(2)} B ${sb.offset.toFixed(2)}`);
const ca = secs(await clock(a)), cb = secs(await clock(b));
check("Progress label in sync (+-1s)", Math.abs(ca - cb) <= 1, `A ${ca}s B ${cb}s`);
check("Play button shows Pause when playing", (await playLabel(a)) === "Pause" && (await playLabel(b)) === "Pause");

// Visualizer receives real data: compare canvas frames
const viz = async (p) => p.evaluate(async () => {
  const c = document.querySelector("canvas"); if (!c) return -1;
  const g = c.getContext("2d"); const grab = () => g.getImageData(0, 0, c.width, c.height).data;
  const f1 = grab(); await new Promise((r) => setTimeout(r, 250)); const f2 = grab();
  let diff = 0, lit = 0; for (let i = 0; i < f1.length; i += 4) { if (f1[i + 3] > 0) lit++; if (f1[i + 3] !== f2[i + 3]) diff++; } return { diff, lit };
});
const v = await viz(a);
check("Visualizer draws and animates while playing", v.lit > 100 && v.diff > 0, JSON.stringify(v));

// PAUSE
await clickLabel(a, "Pause"); await sleep(1500);
check("Pause silences A", (await peakRms(a, 500)) < 0.002);
check("Pause silences B", (await peakRms(b, 500)) < 0.002);
const p1 = await clock(a); await sleep(1500);
check("Progress frozen while paused", (await clock(a)) === p1, p1);
check("Button shows Play when paused", (await playLabel(a)) === "Play" && (await playLabel(b)) === "Play");
// RESUME
await clickLabel(a, "Play"); await sleep(1800);
check("Resume plays again on both", (await peakRms(a, 500)) > 0.01 && (await peakRms(b, 500)) > 0.01);
check("Resume continues (not restart)", secs(await clock(a)) >= secs(p1), `${p1} -> ${await clock(a)}`);

// SEEK to 70%
await seekTo(a, 0.7); await sleep(1800);
const sk = secs(await clock(a)), skb = secs(await clock(b));
check("Seek moves A to ~70% of 14s (9-11s)", sk >= 9 && sk <= 11.5, "A " + sk);
check("Seek mirrored on B (+-1s)", Math.abs(sk - skb) <= 1, `A ${sk} B ${skb}`);

// NEXT / PREVIOUS
await clickLabel(a, "Next track"); await sleep(5500);
check("Next -> title changes on both", (await title(a)).includes("Track B") && (await title(b)).includes("Track B"), await title(b));
check("Next -> audio is the 660Hz file on A and B", Math.abs((await freq(a)) - 660) < 40 && Math.abs((await freq(b)) - 660) < 40, `A ${await freq(a)} B ${await freq(b)}`);
await clickLabel(a, "Previous track"); await sleep(5500);
check("Previous -> back to Track A (440Hz) on both", Math.abs((await freq(a)) - 440) < 30 && Math.abs((await freq(b)) - 440) < 30, `A ${await freq(a)} B ${await freq(b)}`);

// VOLUME (shared) and local MUTE
const full = await peakRms(b, 500);
await a.focus('[aria-label="Room volume"]'); for (let i = 0; i < 6; i++) { await a.keyboard.press("ArrowLeft"); await sleep(60); }
await sleep(1200);
const lowA = await peakRms(a, 500), lowB = await peakRms(b, 500);
check("Room volume down lowers BOTH clients", lowA < full * 0.8 && lowB < full * 0.8, `B before ${full.toFixed(3)} after ${lowB.toFixed(3)}, A after ${lowA.toFixed(3)}`);
await a.focus('[aria-label="Room volume"]'); for (let i = 0; i < 6; i++) { await a.keyboard.press("ArrowRight"); await sleep(60); }
await sleep(1200);
const backB = await peakRms(b, 500); const refA = await peakRms(a, 500);
await clickLabel(b, "Mute this device"); await sleep(800);
const mB = await peakRms(b, 500), mA = await peakRms(a, 500);
check("Local mute silences B", mB < 0.002, "B " + mB.toFixed(4));
check("Local mute does NOT affect A", mA > refA * 0.7 && mA > 0.01, `A ${mA.toFixed(3)} (was ${refA.toFixed(3)})`);
check("Mute leaves shared volume unchanged on B", (await b.$eval('[aria-label="Room volume"]', (e) => e.getAttribute("aria-valuenow"))) === (await a.$eval('[aria-label="Room volume"]', (e) => e.getAttribute("aria-valuenow"))));
await clickLabel(b, "Mute this device"); await sleep(800);
check("Unmute restores B", (await peakRms(b, 500)) > 0.01);

// Hotkey / non-admin cannot control
await b.keyboard.press(" "); await sleep(1500);
check("Non-admin Space does not pause the room", (await playLabel(a)) === "Pause");

fs.writeFileSync("/tmp/s2.json", JSON.stringify({ results, A: A.logs, B: B.logs }, null, 1));
console.log("ERRORS A", JSON.stringify(A.logs.errors.filter(e=>!/ERR_NAME_NOT_RESOLVED|geolocate/.test(e))));
console.log("ERRORS B", JSON.stringify(B.logs.errors.filter(e=>!/ERR_NAME_NOT_RESOLVED|geolocate/.test(e))));
await tryClose(A.browser); await tryClose(B.browser); process.exit(0);
