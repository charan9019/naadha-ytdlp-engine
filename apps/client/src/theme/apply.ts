import { ThemeSettings, getPreset, Corners, PRESETS } from "./presets";
import { isHex, luminance, mix, readableOn, rgbTriplet } from "./color";

const RADII: Record<Corners, [number, number, number, number, number, number]> = {
  // xs, sm, md, lg, xl, 2xl  (px)
  sharp: [1, 2, 3, 4, 6, 8],
  soft: [2, 4, 6, 8, 12, 16],
  round: [4, 8, 12, 16, 22, 28],
};

/** Positions between surface (0) and text (1) for each neutral step */
const NEUTRAL_STEPS: Array<[number, number]> = [
  [800, 0.1],
  [700, 0.19],
  [600, 0.3],
  [500, 0.44],
  [400, 0.58],
  [300, 0.72],
  [200, 0.84],
  [100, 0.93],
  [50, 1],
];

const ACCENT_STEPS: Array<[number, "bg" | "text", number]> = [
  // step, mix toward, amount
  [50, "text", 0.88],
  [100, "text", 0.74],
  [200, "text", 0.55],
  [300, "text", 0.32],
  [400, "text", 0.14],
  [500, "text", 0],
  [600, "bg", 0.18],
  [700, "bg", 0.36],
  [800, "bg", 0.54],
  [900, "bg", 0.7],
  [950, "bg", 0.84],
];

export type TokenMap = Record<string, string>;

export function buildTokens(s: ThemeSettings): { tokens: TokenMap; mode: "dark" | "light" } {
  const p = getPreset(s.presetId);
  const bg = s.bg && isHex(s.bg) ? s.bg : p.bg;
  const surfaceBase = s.surface && isHex(s.surface) ? s.surface : p.surface;
  const accent = s.accent && isHex(s.accent) ? s.accent : p.accent;
  // The mode follows the background, so a custom light background works too.
  const mode = luminance(bg) > 0.4 ? "light" : "dark";
  const text = s.bg && mode !== p.mode ? (mode === "light" ? "#141416" : "#ececea") : p.text;

  const t: TokenMap = {};
  const b = s.borderIntensity / 100;

  // Neutral scale (this is what legacy `neutral-*` classes now read)
  t["--n-950"] = bg;
  t["--n-900"] = surfaceBase;
  for (const [step, pos] of NEUTRAL_STEPS) t[`--n-${step}`] = mix(surfaceBase, text, pos);

  // Accent scale (legacy `primary-*` classes)
  for (const [step, toward, amt] of ACCENT_STEPS) {
    t[`--a-${step}`] = mix(accent, toward === "text" ? (mode === "dark" ? "#ffffff" : "#000000") : bg, amt);
  }

  t["--nd-bg"] = bg;
  t["--nd-surface"] = surfaceBase;
  t["--nd-raised"] = mix(surfaceBase, text, 0.05);
  t["--nd-text"] = text;
  t["--nd-text-dim"] = mix(bg, text, 0.62);
  t["--nd-text-faint"] = mix(bg, text, 0.4);
  t["--nd-accent"] = accent;
  t["--nd-accent-rgb"] = rgbTriplet(accent);
  t["--nd-on-accent"] = readableOn(accent);
  t["--nd-text-rgb"] = rgbTriplet(text);
  t["--nd-bg-rgb"] = rgbTriplet(bg);
  t["--nd-surface-rgb"] = rgbTriplet(surfaceBase);

  // Borders: intensity scales the alpha of the text colour
  const line = (0.04 + 0.2 * b).toFixed(3);
  const lineStrong = (0.08 + 0.3 * b).toFixed(3);
  t["--nd-line"] = `rgb(${rgbTriplet(text)} / ${line})`;
  t["--nd-line-strong"] = `rgb(${rgbTriplet(text)} / ${lineStrong})`;

  // Docked panels: transparency lowers alpha and adds blur
  const alpha = 1 - (s.transparency / 100) * 0.55;
  t["--nd-panel-alpha"] = alpha.toFixed(2);
  t["--nd-panel-blur"] = `${Math.round(6 + (s.transparency / 100) * 18)}px`;

  // Shadcn-style semantic tokens used by the existing components
  t["--background"] = bg;
  t["--foreground"] = text;
  t["--card"] = surfaceBase;
  t["--card-foreground"] = text;
  t["--popover"] = surfaceBase;
  t["--popover-foreground"] = text;
  t["--primary"] = accent;
  t["--primary-foreground"] = readableOn(accent);
  t["--secondary"] = t["--n-800"];
  t["--secondary-foreground"] = text;
  t["--muted"] = t["--n-800"];
  t["--muted-foreground"] = t["--nd-text-dim"];
  t["--accent"] = t["--n-800"];
  t["--accent-foreground"] = text;
  t["--destructive"] = mode === "dark" ? "#7f2630" : "#d1344a";
  t["--destructive-foreground"] = mode === "dark" ? "#ff8f9b" : "#ffffff";
  t["--border"] = `rgb(${rgbTriplet(text)} / ${line})`;
  t["--input"] = `rgb(${rgbTriplet(text)} / ${lineStrong})`;
  t["--ring"] = accent;

  // Pure white / black remap: `text-white` becomes "strong text", `bg-black` becomes "page bg"
  t["--nd-white"] = mode === "dark" ? mix(text, "#ffffff", 0.6) : "#0a0a0b";
  t["--nd-black"] = mode === "dark" ? "#000000" : "#ffffff";

  // Status colours tuned per mode
  t["--nd-ok"] = mode === "dark" ? "#6ee7a8" : "#15803d";
  t["--nd-warn"] = mode === "dark" ? "#fbbf24" : "#b45309";
  t["--nd-bad"] = mode === "dark" ? "#ff6b7a" : "#c81e3a";

  const r = RADII[s.corners];
  ["xs", "sm", "md", "lg", "xl", "2xl"].forEach((k, i) => (t[`--r-${k}`] = `${r[i]}px`));
  t["--radius"] = `${r[3]}px`;

  // Density
  const compact = s.density === "compact";
  t["--nd-pad"] = compact ? "10px" : "16px";
  t["--nd-gap"] = compact ? "6px" : "10px";
  t["--nd-row"] = compact ? "34px" : "44px";
  t["--nd-bar-h"] = compact ? "76px" : "92px";
  t["--nd-rail"] = compact ? "48px" : "56px";

  return { tokens: t, mode };
}

/** Write tokens to <html>. Safe to call on every change. */
export function applyTheme(s: ThemeSettings, root: HTMLElement = document.documentElement) {
  const { tokens, mode } = buildTokens(s);
  for (const [k, v] of Object.entries(tokens)) root.style.setProperty(k, v);
  root.dataset.theme = mode;
  root.dataset.btn = s.buttonStyle;
  root.dataset.density = s.density;
  root.dataset.motion = s.reduceMotion ? "reduce" : "full";
  root.style.colorScheme = mode;
  // Keep the browser UI colour in step with the page
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", tokens["--nd-bg"]);
}

export const THEME_STORAGE_KEY = "naadha.theme.v1";

/**
 * Inline script run before first paint, so a saved theme never flashes the default.
 * It sets only the page colours; the full token set is applied right after hydration.
 */
export const noFlashScript = (): string => {
  const map = Object.fromEntries(PRESETS.map((p) => [p.id, { bg: p.bg, s: p.surface, t: p.text, m: p.mode }]));
  return `(function(){try{
var raw=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(!raw)return;
var st=JSON.parse(raw).state;if(!st)return;
var P=${JSON.stringify(map)};var p=P[st.presetId];if(!p)return;
var bg=st.bg||p.bg,sf=st.surface||p.s,r=document.documentElement.style;
r.setProperty('--nd-bg',bg);r.setProperty('--background',bg);r.setProperty('--n-950',bg);
r.setProperty('--nd-surface',sf);r.setProperty('--n-900',sf);
r.setProperty('--nd-text',p.t);r.setProperty('--foreground',p.t);
r.colorScheme=p.m;document.documentElement.dataset.theme=p.m;
}catch(e){}})();`;
};
