"use client";
import { audioContextManager } from "@/lib/audioContextManager";
import { getFilteredOutputLatencyMs, useGlobalStore } from "@/store/global";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SyncReadout } from "../room/SyncReadout";
import { cn } from "@/lib/utils";

type SinkCtx = AudioContext & { setSinkId?: (id: string) => Promise<void>; sinkId?: string | { type: string } };

/** Output device selection (where the browser allows it) and the sync numbers that matter. */
export function AudioPanel() {
  const rtt = useGlobalStore((s) => s.roundTripEstimate);
  const offset = useGlobalStore((s) => s.offsetEstimate);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [current, setCurrent] = useState("default");
  const [supported] = useState(() => typeof AudioContext !== "undefined" && "setSinkId" in AudioContext.prototype);

  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const load = () =>
      navigator.mediaDevices.enumerateDevices().then(
        (d) => setDevices(d.filter((x) => x.kind === "audiooutput")),
        () => {}
      );
    load();
    navigator.mediaDevices.addEventListener?.("devicechange", load);
    return () => navigator.mediaDevices.removeEventListener?.("devicechange", load);
  }, []);

  const choose = async (id: string) => {
    try {
      await (audioContextManager.getContext() as SinkCtx).setSinkId?.(id === "default" ? "" : id);
      setCurrent(id);
      toast.success("Output changed");
    } catch {
      toast.error("This browser could not switch to that output");
    }
  };

  const latency = getFilteredOutputLatencyMs();

  return (
    <div className="grid gap-6">
      <section>
        <h3 className="nd-label mb-3">Output device</h3>
        {!supported ? (
          <p className="text-xs leading-relaxed text-[var(--nd-text-dim)]">
            This browser plays through the system default output. Change it in your system sound settings. Chrome and
            Edge can switch it here.
          </p>
        ) : (
          <ul className="border border-[var(--nd-line)]">
            {[
              { deviceId: "default", label: "System default" } as Pick<MediaDeviceInfo, "deviceId" | "label">,
              ...devices.filter((d) => d.deviceId !== "default"),
            ].map((d, i) => (
              <li key={d.deviceId || i}>
                <button
                  type="button"
                  onClick={() => choose(d.deviceId)}
                  aria-pressed={current === d.deviceId}
                  className={cn(
                    "flex w-full items-center justify-between border-b border-[var(--nd-line)] px-3 py-2.5 text-left text-xs last:border-b-0 hover:bg-[rgb(var(--nd-text-rgb)/0.04)]",
                    current === d.deviceId && "text-[var(--nd-accent)]"
                  )}
                >
                  <span className="truncate">{d.label || `Output ${i}`}</span>
                  {current === d.deviceId && <span className="nd-label !text-[var(--nd-accent)]">Active</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-[var(--nd-text-faint)]">
          Device names appear after the browser has allowed audio device access.
        </p>
      </section>

      <section>
        <h3 className="nd-label mb-3">Timing</h3>
        <dl className="grid grid-cols-3 gap-4 border border-[var(--nd-line)] p-3">
          {[
            ["Round trip", `${rtt.toFixed(0)} ms`],
            ["Clock offset", `${offset.toFixed(1)} ms`],
            ["Output delay", `${latency.toFixed(0)} ms`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="nd-label !text-[9px]">{k}</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="nd-label mb-3">Manual nudge</h3>
        <SyncReadout expanded />
        <p className="mt-3 text-xs leading-relaxed text-[var(--nd-text-dim)]">
          If this device sounds late or early next to another one, nudge it until the beats line up. Wired speakers need
          this less than Bluetooth.
        </p>
      </section>
    </div>
  );
}
