/**
 * NAADHA theme presets.
 * Every preset is a small set of base colors. The engine (apply.ts) builds the
 * full token set (neutral scale, accent scale, borders, surfaces) from these.
 */
export type ThemeMode = "dark" | "light";

export interface ThemePreset {
  id: string;
  name: string;
  mode: ThemeMode;
  /** Page background */
  bg: string;
  /** Panels / docked surfaces (starting colour, engine layers it) */
  surface: string;
  /** Main text colour */
  text: string;
  /** Accent colour */
  accent: string;
  /** Short note shown in the picker */
  note: string;
}

export const PRESETS: ThemePreset[] = [
  {
    id: "obsidian",
    name: "Obsidian",
    mode: "dark",
    bg: "#050506",
    surface: "#0e0f11",
    text: "#ececea",
    accent: "#c8f169",
    note: "OLED black, lime signal",
  },
  {
    id: "carbon",
    name: "Carbon",
    mode: "dark",
    bg: "#121316",
    surface: "#1a1c20",
    text: "#e6e7e9",
    accent: "#7fb4ff",
    note: "Graphite, cool steel",
  },
  {
    id: "midnight",
    name: "Midnight",
    mode: "dark",
    bg: "#070b17",
    surface: "#0e1424",
    text: "#e4e9f6",
    accent: "#4fd1c5",
    note: "Deep navy, teal",
  },
  {
    id: "aurora",
    name: "Aurora",
    mode: "dark",
    bg: "#06100e",
    surface: "#0c1a17",
    text: "#e3f1ec",
    accent: "#5eead4",
    note: "Green night, mint glow",
  },
  {
    id: "crimson",
    name: "Crimson",
    mode: "dark",
    bg: "#0b0506",
    surface: "#150c0d",
    text: "#f2e8e6",
    accent: "#ff4d5e",
    note: "Dark red room",
  },
  {
    id: "violet",
    name: "Violet",
    mode: "dark",
    bg: "#0a0711",
    surface: "#130e1d",
    text: "#ece8f5",
    accent: "#a78bfa",
    note: "Ink violet, soft light",
  },
  {
    id: "pure-light",
    name: "Pure Light",
    mode: "light",
    bg: "#f4f4f1",
    surface: "#ffffff",
    text: "#141416",
    accent: "#1a5fd0",
    note: "Paper white, blue ink",
  },
];

export const DEFAULT_PRESET_ID = "obsidian";

export const ACCENT_SWATCHES = ["#c8f169", "#7fb4ff", "#4fd1c5", "#ff4d5e", "#a78bfa", "#ffb454", "#ff7ac6", "#e6e7e9"];

export type ButtonStyle = "solid" | "outline" | "soft";
export type Density = "comfortable" | "compact";
export type Corners = "sharp" | "soft" | "round";

export interface ThemeSettings {
  presetId: string;
  accent: string | null; // null = use preset accent
  bg: string | null;
  surface: string | null;
  buttonStyle: ButtonStyle;
  /** 0 – 100: how visible borders and dividers are */
  borderIntensity: number;
  /** 0 – 100: how see-through docked panels are (blur shows the backdrop) */
  transparency: number;
  density: Density;
  corners: Corners;
  /** Turns off the moving visualizer and ambient glow */
  reduceMotion: boolean;
}

export const DEFAULT_SETTINGS: ThemeSettings = {
  presetId: DEFAULT_PRESET_ID,
  accent: null,
  bg: null,
  surface: null,
  buttonStyle: "solid",
  borderIntensity: 50,
  transparency: 25,
  density: "comfortable",
  corners: "sharp",
  reduceMotion: false,
};

export const getPreset = (id: string): ThemePreset => PRESETS.find((p) => p.id === id) ?? PRESETS[0];
