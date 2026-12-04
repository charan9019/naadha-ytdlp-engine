"use client";
import { cn } from "@/lib/utils";
import { MAX_NTP_MEASUREMENTS, useGlobalStore } from "@/store/global";
import { useRoomStore } from "@/store/room";
import { Crown, LogOut, Settings2, Users } from "lucide-react";
import Link from "next/link";
import { Mark } from "../ui/Logo";
import { Dot, Tip } from "../ui/kit";
import { InviteButtons, formatCode } from "./Invite";

/** Slim top bar: where you are, how healthy the connection is, and the exits. */
export function StatusBar({ onSettings, onLeave }: { onSettings: () => void; onLeave: () => void }) {
  const roomId = useRoomStore((s) => s.roomId);
  const isSynced = useGlobalStore((s) => s.isSynced);
  const ws = useGlobalStore((s) => s.socket?.readyState ?? -1);
  const reconnecting = useGlobalStore((s) => s.reconnectionInfo.isReconnecting);
  const rtt = useGlobalStore((s) => s.roundTripEstimate);
  const users = useGlobalStore((s) => s.connectedClients.length);
  const isAdmin = useGlobalStore((s) => s.currentUser?.isAdmin ?? false);
  const measured = useGlobalStore((s) => s.syncMeasurements.length);

  const conn = reconnecting
    ? { tone: "warn" as const, label: "Reconnecting", pulse: true }
    : ws !== 1
      ? { tone: "bad" as const, label: "Offline", pulse: false }
      : isSynced
        ? { tone: "ok" as const, label: "In sync", pulse: false }
        : {
            tone: "warn" as const,
            label: `Calibrating ${Math.round((measured / MAX_NTP_MEASUREMENTS) * 100)}%`,
            pulse: true,
          };

  return (
    <header className="nd-hair-b flex h-10 shrink-0 items-center gap-3 px-3 lg:px-4">
      <Link href="/" aria-label="NAADHA home" className="flex items-center gap-2 text-[var(--nd-text)] lg:hidden">
        <Mark className="size-6" />
      </Link>

      <div className="flex items-center gap-2">
        <span className="nd-label hidden sm:inline">Room</span>
        <span className="font-mono text-[13px] font-semibold tracking-[0.14em]">{formatCode(roomId)}</span>
        {isAdmin && (
          <Tip label="You are an admin">
            <Crown className="size-3.5 text-[var(--nd-warn)]" fill="currentColor" aria-label="Admin" />
          </Tip>
        )}
        <span className="ml-1 hidden sm:flex">
          <InviteButtons />
        </span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div
          className="flex items-center gap-2 border border-[var(--nd-line)] px-2.5 py-1"
          role="status"
          aria-live="polite"
        >
          <Dot tone={conn.tone} pulse={conn.pulse} />
          <span className="nd-label !text-[var(--nd-text-dim)]">{conn.label}</span>
          {ws === 1 && (
            <span className={cn("hidden font-mono text-[10px] tabular-nums text-[var(--nd-text-faint)] md:inline")}>
              {rtt.toFixed(0)}ms
            </span>
          )}
        </div>
        <div className="hidden items-center gap-1.5 text-[var(--nd-text-dim)] sm:flex" title="Devices in this room">
          <Users className="size-3.5" />
          <span className="font-mono text-xs tabular-nums">{users}</span>
        </div>
        <span className="lg:hidden">
          <Tip label="Settings" kbd=",">
            <button type="button" className="nd-icon-btn" onClick={onSettings} aria-label="Settings">
              <Settings2 className="size-4" />
            </button>
          </Tip>
        </span>
        <Tip label="Leave room">
          <button type="button" className="nd-icon-btn lg:hidden" onClick={onLeave} aria-label="Leave room">
            <LogOut className="size-4" />
          </button>
        </Tip>
      </div>
    </header>
  );
}
