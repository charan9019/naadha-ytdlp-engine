"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { applyTheme, THEME_STORAGE_KEY } from "./apply";
import { DEFAULT_SETTINGS, ThemeSettings, getPreset } from "./presets";

interface ThemeState extends ThemeSettings {
  set: (patch: Partial<ThemeSettings>) => void;
  /** Choosing a preset clears the custom colours so the preset shows cleanly */
  setPreset: (id: string) => void;
  reset: () => void;
}

const pickSettings = (s: ThemeState): ThemeSettings => ({
  presetId: s.presetId,
  accent: s.accent,
  bg: s.bg,
  surface: s.surface,
  buttonStyle: s.buttonStyle,
  borderIntensity: s.borderIntensity,
  transparency: s.transparency,
  density: s.density,
  corners: s.corners,
  reduceMotion: s.reduceMotion,
});

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      setPreset: (id) => set({ presetId: getPreset(id).id, accent: null, bg: null, surface: null }),
      reset: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickSettings(s as ThemeState),
      version: 1,
    }
  )
);

/** Subscribe once: every change repaints the whole app, no refresh needed. */
let started = false;
export function startThemeEngine() {
  if (started || typeof document === "undefined") return;
  started = true;
  applyTheme(pickSettings(useThemeStore.getState()));
  useThemeStore.subscribe((state) => applyTheme(pickSettings(state)));
}
