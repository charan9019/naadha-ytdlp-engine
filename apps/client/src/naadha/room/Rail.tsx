"use client";
import { cn } from "@/lib/utils";
import { LogOut, MessageSquare, Settings2, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { Mark } from "../ui/Logo";
import { Tip } from "../ui/kit";
import type { DockView } from "./useHotkeys";

export const DOCK_ITEMS: Array<{ id: DockView; label: string; key: string; Icon: typeof Users }> = [
  { id: "room", label: "Room and devices", key: "1", Icon: Users },
  { id: "fx", label: "Effects", key: "2", Icon: SlidersHorizontal },
  { id: "chat", label: "Chat", key: "3", Icon: MessageSquare },
];

/** Desktop left rail: panel switcher on top, settings and exit at the bottom. */
export function Rail({
  dock,
  onDock,
  onSettings,
  onLeave,
}: {
  dock: DockView | null;
  onDock: (v: DockView) => void;
  onSettings: () => void;
  onLeave: () => void;
}) {
  return (
    <nav
      aria-label="Panels"
      className="nd-hair-r hidden shrink-0 flex-col items-center gap-1 py-3 lg:flex"
      style={{ width: "var(--nd-rail)" }}
    >
      <Link href="/" aria-label="NAADHA lobby" className="mb-4 text-[var(--nd-text)]">
        <Mark className="size-8" />
      </Link>
      {DOCK_ITEMS.map(({ id, label, key, Icon }) => (
        <Tip key={id} label={label} kbd={key} side="right">
          <button
            type="button"
            onClick={() => onDock(id)}
            aria-pressed={dock === id}
            aria-label={label}
            className={cn("nd-icon-btn relative !size-10", dock === id && "!text-[var(--nd-accent)]")}
          >
            {dock === id && <span className="absolute inset-y-2 -left-px w-[2px] bg-[var(--nd-accent)]" />}
            <Icon className="size-[18px]" />
          </button>
        </Tip>
      ))}
      <div className="mt-auto flex flex-col items-center gap-1">
        <Tip label="Settings" kbd="," side="right">
          <button type="button" onClick={onSettings} aria-label="Settings" className="nd-icon-btn !size-10">
            <Settings2 className="size-[18px]" />
          </button>
        </Tip>
        <Tip label="Leave room" side="right">
          <button type="button" onClick={onLeave} aria-label="Leave room" className="nd-icon-btn !size-10">
            <LogOut className="size-[18px]" />
          </button>
        </Tip>
      </div>
    </nav>
  );
}
