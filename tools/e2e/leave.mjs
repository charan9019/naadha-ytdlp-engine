import { setup2, check, sleep, peakRms, clickTrack, tryClose } from "./lib.mjs";
const { A, B } = await setup2(String(100000 + Math.floor(Math.random() * 899999)));
const a = A.page, b = B.page;
await clickTrack(a, "Track A 440Hz"); await sleep(3500);
check("B hears audio before leaving", (await peakRms(b, 500)) > 0.01);
await b.evaluate(() => document.querySelector('nav[aria-label="Panels"] [aria-label="Leave room"]').click()); await sleep(800);
await b.screenshot({ path: "/home/claude/t/leave-dialog.png" });
const btns = await b.$$eval("button", (e) => e.map((x) => x.textContent.trim()).filter((t) => /leave|stay/i.test(t)));
console.log("buttons:", JSON.stringify(btns));
await b.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].find((x) => x.textContent.trim() === "Leave").click()); await sleep(2500);
check("Leave -> lobby URL", /\/rooms$/.test(b.url()), b.url());
const audioState = await b.evaluate(() => ({ rms: window.__rms(), ctxs: performance.now() > 0 }));
let m = 0; for (let i = 0; i < 12; i++) { m = Math.max(m, await b.evaluate(() => window.__rms())); await sleep(50); }
check("Audio stops on B after leaving (cleanup)", m < 0.002, "rms " + m.toFixed(4));
const mem = await b.evaluate(() => { const s = window.__naadhaStore?.getState(); return s ? { sources: s.audioSources.length, playing: s.isPlaying, socket: s.socket?.readyState } : null; });
console.log("store after leave:", JSON.stringify(mem));
check("A keeps playing after B leaves", (await peakRms(a, 500)) > 0.01);
await tryClose(A.browser); await tryClose(B.browser); process.exit(0);
