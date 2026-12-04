import { launch, joinRoom, enterRoom, sleep } from "./lib.mjs";
import fs from "fs";
const THEMES = ["obsidian", "carbon", "midnight", "aurora", "crimson", "violet", "pure-light"];
const VIEWS = { phone: [390, 844], tablet: [820, 1180], desktop: [1440, 900] };
const A = await launch("A");
const p = A.page;
const rep = [];
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const cr = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
await joinRoom(p, String(300000 + Math.floor(Math.random() * 600000)), "alice");
await enterRoom(p);
await sleep(1500);
for (const [vn, [w, h]] of Object.entries(VIEWS)) {
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: vn === "phone", hasTouch: vn !== "desktop" });
  for (const t of THEMES) {
    await p.evaluate((id) => {
      localStorage.setItem("naadha.theme.v1", JSON.stringify({ state: { presetId: id, accent: null, bg: null, surface: null, buttonStyle: "solid", borderIntensity: 50, transparency: 25, density: "comfortable", corners: "sharp", reduceMotion: false }, version: 1 }));
    }, t);
    await p.reload({ waitUntil: "domcontentloaded" });
    await sleep(1500);
    const gate = await p.$("button::-p-text(Enter room)");
    if (gate) {
      await gate.click();
      await sleep(800);
    }
    const m = await p.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const v = (n) => cs.getPropertyValue(n).trim();
      return {
        theme: document.documentElement.dataset.theme, bg: v("--nd-bg"), text: v("--nd-text"), dim: v("--nd-text-dim"), accent: v("--nd-accent"), onAccent: v("--nd-on-accent"),
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        tiny: [...document.querySelectorAll("button")].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.width < 28 || r.height < 28); }).length,
      };
    });
    rep.push({ view: vn, theme: t, mode: m.theme, text: +cr(m.bg, m.text).toFixed(1), dim: +cr(m.bg, m.dim).toFixed(1), accent: +cr(m.bg, m.accent).toFixed(1), onAccent: +cr(m.accent, m.onAccent).toFixed(1), overflowX: m.overflowX, small: m.tiny });
    if ((vn === "phone" && ["obsidian", "pure-light"].includes(t)) || (vn === "tablet" && t === "aurora") || (vn === "desktop" && t === "pure-light")) await p.screenshot({ path: `/home/claude/t/th-${vn}-${t}.png` });
  }
}
fs.writeFileSync("/tmp/themes.json", JSON.stringify(rep));
for (const r of rep) console.log(JSON.stringify(r));
console.log("errors", JSON.stringify(A.logs.errors.filter((e) => !/NAME_NOT_RESOLVED|geolocate/.test(e))));
await A.browser.close();
process.exit(0);
