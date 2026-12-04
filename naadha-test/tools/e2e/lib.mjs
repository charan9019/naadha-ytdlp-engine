import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const BASE = "http://localhost:3000";

// Installed before any page script: records what really reaches the speakers.
const PROBE = () => {
  const starts = [];
  window.__starts = starts;
  window.__ctxs = [];
  const OrigCtx = window.AudioContext;
  const origConnect = AudioNode.prototype.connect;
  let analyser = null, ctx0 = null;
  AudioNode.prototype.connect = function (dest, ...a) {
    const r = origConnect.call(this, dest, ...a);
    try {
      if (dest instanceof AudioDestinationNode) {
        if (!analyser) { ctx0 = this.context; analyser = ctx0.createAnalyser(); analyser.fftSize = 2048; window.__analyser = analyser; }
        origConnect.call(this, analyser);
        window.__tapped = (window.__tapped || 0) + 1; window.__master = this;
      }
    } catch {}
    return r;
  };
  const origStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0, dur) {
    const c = this.context;
    this.__st = +Math.max(when, c.currentTime).toFixed(2); starts.push({ when, offset, ctxTime: c.currentTime, wallStart: Date.now() + (Math.max(when, c.currentTime) - c.currentTime) * 1000, dur, bufDur: this.buffer?.duration });
    return origStart.call(this, when, offset, dur);
  };
  const origStop = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.stop = function (...a) { this.__stopped = true; (window.__stops ||= []).push({ t: Date.now(), bufDur: this.buffer?.duration, ctxTime: this.context.currentTime, stack: new Error().stack.split('\n').slice(2,7).map(x=>x.trim().slice(0,110)) }); return origStop.apply(this, a); };
  const desc = Object.getOwnPropertyDescriptor(AudioScheduledSourceNode.prototype, 'onended') || Object.getOwnPropertyDescriptor(EventTarget.prototype, 'onended');
  window.__ended = [];
  Object.defineProperty(AudioBufferSourceNode.prototype, 'onended', {
    configurable: true,
    get() { return this.__oe || null; },
    set(fn) {
      this.__oe = fn;
      if (!fn) { this.removeEventListener('ended', this.__wrap); this.__wrap = null; return; }
      if (this.__wrap) this.removeEventListener('ended', this.__wrap);
      this.__wrap = (e) => { window.__ended.push({ t: Date.now() % 100000, ctx: +this.context.currentTime.toFixed(2), bufDur: this.buffer?.duration, startedCtx: this.__st, stopped: !!this.__stopped }); fn.call(this, e); };
      this.addEventListener('ended', this.__wrap);
    },
  });
  window.__rms = () => {
    if (!analyser) return -1;
    const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
    let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length);
  };
};

export async function launch(name) {
  const browser = await puppeteer.launch({
    args: [...chromium.args, "--autoplay-policy=no-user-gesture-required", "--window-size=1440,900"],
    executablePath: await chromium.executablePath(),
    headless: "shell",
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  const logs = { errors: [], warns: [], failed: [] };
  page.on("console", (m) => { const t = m.text(); if (m.type() === "error") logs.errors.push(t.slice(0, 300)); else if (m.type() === "warning") logs.warns.push(t.slice(0, 200)); });
  page.on("pageerror", (e) => logs.errors.push("PAGEERROR " + String(e).slice(0, 300)));
  page.on("requestfailed", (r) => logs.failed.push(r.url().slice(0, 120) + " " + r.failure()?.errorText));
  await page.evaluateOnNewDocument(PROBE);
  return { browser, page, logs, name };
}

export async function joinRoom(page, code, name) {
  await page.goto(BASE + "/rooms", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForFunction(() => !!window.__naadhaStore, { timeout: 60000 }); // app JS is running
  await new Promise((r) => setTimeout(r, 400));
  await page.evaluate((n) => localStorage.setItem("naadha.tmp", n), name);
  const input = await page.waitForSelector('input[aria-label^="Room code"]');
  await input.type(code);
  const btn = await page.waitForSelector("button::-p-text(Join room)");
  await btn.click();
}

export async function enterRoom(page) {
  const b = await page.waitForSelector("button::-p-text(Enter room)", { timeout: 60000 });
  await b.click();
  await page.waitForSelector('button[aria-label="Settings"]', { timeout: 30000 });
}

export const text = (page, sel) => page.$eval(sel, (e) => e.textContent).catch(() => null);
export const rms = (page) => page.evaluate(() => window.__rms());
export async function peakRms(page, ms = 800) {
  const end = Date.now() + ms; let m = 0;
  while (Date.now() < end) { m = Math.max(m, await rms(page)); await sleep(40); }
  return m;
}
export const clickLabel = async (page, label) => { const el = await page.waitForSelector(`[aria-label="${label}"]`, { timeout: 8000 }); await el.click(); };
export const tryClose = (b) => b.close().catch(() => {});

export const results = [];
export const check = (name, pass, detail = "") => { results.push({ name, pass: !!pass, detail: String(detail) }); console.log((pass ? "PASS " : "FAIL ") + name + (detail ? "  :: " + detail : "")); };

export async function uploadTracks(page, files = ["Track A 440Hz", "Track B 660Hz", "Track C 880Hz"]) {
  await (await page.waitForSelector('button[role="tab"]::-p-text(Add file)')).click();
  for (const f of files) {
    const i = await page.waitForSelector('input[type="file"]');
    await i.uploadFile(`/home/claude/t/audio/${f}.mp3`);
    await sleep(3200);
  }
  await (await page.waitForSelector('button[role="tab"]::-p-text(Queue)')).click();
}

// Two independent browsers in one room. A is first (admin), B second.
export async function setup2(code) {
  const A = await launch("A");
  await joinRoom(A.page, code, "alice");
  await enterRoom(A.page);
  await uploadTracks(A.page);
  const B = await launch("B");
  await joinRoom(B.page, code, "bob");
  await enterRoom(B.page);
  await sleep(2500);
  return { A, B };
}

export const title = (p) => p.$eval("h1", (e) => e.textContent).catch(() => null);
export const clock = (p) => p.$eval('[aria-label="Seek"]', (e) => e.previousElementSibling.textContent).catch(() => null);
export const secs = (s) => (s && s.includes(":") ? s.split(":").reduce((a, v) => a * 60 + Number(v), 0) : NaN);
export const playLabel = (p) => p.$eval('button[aria-label="Play"], button[aria-label="Pause"]', (e) => e.getAttribute("aria-label")).catch(() => null);
export const freq = (p) => p.evaluate(() => {
  const an = window.__analyser; if (!an) return 0;
  const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d);
  let z = 0; for (let i = 1; i < d.length; i++) if (d[i - 1] < 0 && d[i] >= 0) z++;
  return Math.round((z * an.context.sampleRate) / d.length);
});
export async function seekTo(page, frac) {
  const box = await (await page.$('[aria-label="Seek"]')).boundingBox();
  await page.mouse.click(box.x + box.width * frac, box.y + box.height / 2);
}
export const clickTrack = async (page, name) => (await page.waitForSelector(`button::-p-text(${name})`)).click();
