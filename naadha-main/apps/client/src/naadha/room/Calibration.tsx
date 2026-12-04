"use client";
import { cn } from "@/lib/utils";
import { MAX_NTP_MEASUREMENTS, useGlobalStore } from "@/store/global";
import { useRoomStore } from "@/store/room";
import { Check, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Logo } from "../ui/Logo";
import { Dot } from "../ui/kit";
import { formatCode } from "./Invite";

const STEPS = MAX_NTP_MEASUREMENTS;

function Step({
  state,
  label,
  detail,
}: {
  state: "done" | "active" | "wait" | "fail";
  label: string;
  detail?: string;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-[var(--nd-line)] py-2.5 last:border-b-0">
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center border",
          state === "done"
            ? "border-[var(--nd-ok)] text-[var(--nd-ok)]"
            : state === "fail"
              ? "border-[var(--nd-bad)] text-[var(--nd-bad)]"
              : state === "active"
                ? "border-[var(--nd-accent)] text-[var(--nd-accent)]"
                : "border-[var(--nd-line)] text-[var(--nd-text-faint)]"
        )}
      >
        {state === "done" ? (
          <Check className="size-3" />
        ) : state === "active" ? (
          <Loader2 className="size-3 animate-spin" />
        ) : state === "fail" ? (
          <span className="text-[10px] leading-none">!</span>
        ) : null}
      </span>
      <span className={cn("flex-1 text-[13px]", state === "wait" && "text-[var(--nd-text-faint)]")}>{label}</span>
      {detail && <span className="font-mono text-[11px] tabular-nums text-[var(--nd-text-dim)]">{detail}</span>}
    </li>
  );
}

/**
 * Connection gate. It covers: first calibration, the "Enter room" step that
 * browsers need before audio may play, reconnecting, and giving up.
 */
export function Calibration() {
  const roomId = useRoomStore((s) => s.roomId);
  const measured = useGlobalStore((s) => s.syncMeasurements.length);
  const isSynced = useGlobalStore((s) => s.isSynced);
  const rtt = useGlobalStore((s) => s.roundTripEstimate);
  const offset = useGlobalStore((s) => s.offsetEstimate);
  const ws = useGlobalStore((s) => s.socket?.readyState ?? -1);
  const rc = useGlobalStore((s) => s.reconnectionInfo);
  const started = useGlobalStore((s) => s.hasUserStartedSystem);
  const player = useGlobalStore((s) => s.audioPlayer);
  const enter = useGlobalStore((s) => s.setIsInitingSystem);
  const loading = useGlobalStore((s) => s.audioSources.filter((a) => a.status === "loading").length);

  const failed = rc.isReconnecting && rc.currentAttempt >= rc.maxAttempts;
  const lit = Math.min(STEPS, measured);
  const ready = isSynced && !started;

  const title = failed
    ? "Connection lost"
    : rc.isReconnecting
      ? "Reconnecting"
      : ready
        ? "Locked in"
        : started
          ? "Re-syncing"
          : "Finding the beat";
  const sub = failed
    ? `We tried ${rc.maxAttempts} times and could not reach the room.`
    : rc.isReconnecting
      ? `Attempt ${rc.currentAttempt} of ${rc.maxAttempts}. Your place in the room is kept.`
      : ready
        ? "This device now shares the room's clock. Enter to start listening."
        : "Measuring the delay between this device and the room so every speaker lands on the same beat.";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[var(--nd-bg)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Connecting to room"
    >
      <div className="nd-ambient pointer-events-none absolute inset-0" />
      <div className="nd-rise relative w-full max-w-[26rem]">
        <div className="mb-8 flex items-center justify-between">
          <Logo animate={!ready && !failed} />
          <span className="nd-label">Room {formatCode(roomId)}</span>
        </div>

        <div className="nd-marks nd-panel-flat p-6">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--nd-text-dim)]">{sub}</p>

          {/* Signal lock: one tick per clock measurement */}
          <div className="mt-6" aria-label={`Clock measurements ${lit} of ${STEPS}`}>
            <div className="flex h-8 items-end gap-[3px]">
              {Array.from({ length: STEPS }, (_, i) => (
                <span
                  key={i}
                  className="flex-1 transition-all duration-200"
                  style={{
                    height: `${40 + ((i * 37) % 60)}%`,
                    background: failed
                      ? "var(--nd-bad)"
                      : i < lit || ready
                        ? "var(--nd-accent)"
                        : "var(--nd-line-strong)",
                    opacity: failed ? 0.5 : i < lit || ready ? 1 : 0.6,
                  }}
                />
              ))}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] tabular-nums text-[var(--nd-text-faint)]">
              <span>
                {lit}/{STEPS} samples
              </span>
              <span>
                {isSynced ? `RTT ${rtt.toFixed(0)}ms  OFF ${offset >= 0 ? "+" : ""}${offset.toFixed(1)}ms` : "waiting"}
              </span>
            </div>
          </div>

          <ul className="mt-5 border-t border-[var(--nd-line)]">
            <Step
              state={ws === 1 ? "done" : failed ? "fail" : "active"}
              label="Room connection"
              detail={ws === 1 ? "open" : ws === 0 ? "connecting" : "closed"}
            />
            <Step
              state={isSynced ? "done" : ws === 1 ? "active" : "wait"}
              label="Clock sync"
              detail={isSynced ? "locked" : `${lit}/${STEPS}`}
            />
            <Step
              state={player ? "done" : "active"}
              label="Audio engine"
              detail={loading > 0 ? `${loading} loading` : player ? "ready" : undefined}
            />
          </ul>

          <div className="mt-6">
            {failed ? (
              <div className="grid gap-2">
                <button type="button" className="nd-btn nd-btn-primary h-10" onClick={() => window.location.reload()}>
                  <RefreshCw className="size-3.5" /> Try again
                </button>
                <Link href="/" className="nd-btn nd-btn-ghost h-10">
                  Back to lobby
                </Link>
              </div>
            ) : ready ? (
              <button
                type="button"
                autoFocus
                className="nd-btn nd-btn-primary nd-notch-sm h-11 w-full !rounded-none text-[13px] uppercase tracking-[0.2em]"
                onClick={() => enter(false)}
              >
                Enter room
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[var(--nd-text-dim)]">
                <Dot tone={rc.isReconnecting ? "warn" : "idle"} pulse />
                {rc.isReconnecting ? "Trying to restore the connection" : "This usually takes a few seconds"}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
