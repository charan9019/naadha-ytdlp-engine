"use client";
import { useGlobalStore } from "@/store/global";
import { useEffect, useRef } from "react";
import { useTransportActions } from "./Transport";

export type DockView = "room" | "fx" | "chat";

interface Opts {
  openSettings: (tab?: "appearance" | "keys") => void;
  openDock: (v: DockView) => void;
  toggleDock: () => void;
}

/** Keyboard control for the whole room. Ignored while typing or while a dialog is open. */
export function useHotkeys({ openSettings, openDock, toggleDock }: Opts) {
  const a = useTransportActions();
  const ref = useRef({ a, openSettings, openDock, toggleDock });
  useEffect(() => {
    ref.current = { a, openSettings, openDock, toggleDock };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable))
        return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      // Let focused sliders and buttons use their own arrow/space handling
      if (t?.getAttribute("role") === "slider" && e.key.startsWith("Arrow")) return;
      if (t?.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;

      const { a, openSettings, openDock, toggleDock } = ref.current;
      const st = useGlobalStore.getState();
      switch (e.key) {
        case " ":
          e.preventDefault();
          a.togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          a.seekBy(e.shiftKey ? 15 : 5);
          break;
        case "ArrowLeft":
          e.preventDefault();
          a.seekBy(e.shiftKey ? -15 : -5);
          break;
        case "]":
          a.next();
          break;
        case "[":
          a.prev();
          break;
        case "ArrowUp":
        case "ArrowDown": {
          if (!a.canMutate) break;
          e.preventDefault();
          const v = Math.min(1, Math.max(0, st.globalVolume + (e.key === "ArrowUp" ? 0.05 : -0.05)));
          st.sendGlobalVolumeUpdate(v);
          break;
        }
        case "m":
        case "M":
          st.toggleMute();
          break;
        case "1":
          openDock("room");
          break;
        case "2":
          openDock("fx");
          break;
        case "3":
          openDock("chat");
          break;
        case "\\":
          toggleDock();
          break;
        case ",":
          e.preventDefault();
          openSettings("appearance");
          break;
        case "?":
          openSettings("keys");
          break;
        default:
          return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
