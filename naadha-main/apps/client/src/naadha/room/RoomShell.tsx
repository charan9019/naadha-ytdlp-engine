"use client";
import { Chat } from "@/components/dashboard/right/Chat";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/player/store";
import { useGlobalStore } from "@/store/global";
import { useRoomStore } from "@/store/room";
import { ListMusic, MessageSquare, SlidersHorizontal, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SettingsDialog, SettingsTab } from "../settings/SettingsDialog";
import { Calibration } from "./Calibration";
import { EffectsPanel } from "./EffectsPanel";
import { Library } from "./Library";
import { MembersPanel } from "./MembersPanel";
import { DOCK_ITEMS, Rail } from "./Rail";
import { Stage } from "./Stage";
import { StatusBar } from "./StatusBar";
import { Transport } from "./Transport";
import { DockView, useHotkeys } from "./useHotkeys";
import { formatCode } from "./Invite";

type Bp = "mobile" | "tablet" | "desktop";
function useBreakpoint(): Bp {
  const [bp, setBp] = useState<Bp>("desktop");
  useEffect(() => {
    const calc = () => setBp(window.innerWidth < 768 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop");
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);
  return bp;
}

function DockBody({ view }: { view: DockView }) {
  if (view === "room") return <MembersPanel />;
  if (view === "fx") return <EffectsPanel />;
  return (
    <div className="h-full min-h-0">
      <Chat />
    </div>
  );
}

export function RoomShell() {
  const router = useRouter();
  const bp = useBreakpoint();
  const roomId = useRoomStore((s) => s.roomId);
  const isSynced = useGlobalStore((s) => s.isSynced);
  const initing = useGlobalStore((s) => s.isInitingSystem);
  const started = useGlobalStore((s) => s.hasUserStartedSystem);

  const [dock, setDock] = useState<DockView | null>("room");
  const [mobileView, setMobileView] = useState<"play" | DockView>("play");
  const [settings, setSettings] = useState<{ open: boolean; tab: SettingsTab }>({ open: false, tab: "appearance" });
  const [leaving, setLeaving] = useState(false);

  // Rooms and solo share one audio graph: entering a room pauses personal playback.
  useEffect(() => {
    usePlayer.getState().pause();
  }, []);

  const openDock = (v: DockView) => {
    if (bp === "desktop") setDock((d) => (d === v ? null : v));
    else setMobileView(v);
  };
  useHotkeys({
    openSettings: (tab = "appearance") => setSettings({ open: true, tab }),
    openDock,
    toggleDock: () => setDock((d) => (d ? null : "room")),
  });

  const showGate = initing || (!isSynced && started);
  const ready = isSynced && !initing;
  const mobile = bp !== "desktop";

  const leave = () => router.push("/rooms");

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-dvh w-full overflow-hidden bg-[var(--nd-bg)] text-[var(--nd-text)]">
        {showGate && <Calibration />}
        {ready && (
          <>
            <Rail
              dock={dock}
              onDock={openDock}
              onSettings={() => setSettings({ open: true, tab: "appearance" })}
              onLeave={() => setLeaving(true)}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <StatusBar
                onSettings={() => setSettings({ open: true, tab: "appearance" })}
                onLeave={() => setLeaving(true)}
              />

              <div className="flex min-h-0 flex-1">
                {bp === "desktop" ? (
                  <main className="flex min-w-0 flex-1 flex-col">
                    <Stage className="shrink-0" />
                    <div className="nd-hair-t min-h-0 flex-1">
                      <Library />
                    </div>
                  </main>
                ) : mobileView === "play" ? (
                  <main className={cn("flex min-h-0 min-w-0 flex-1", bp === "tablet" ? "flex-row" : "flex-col")}>
                    <Stage className={cn(bp === "tablet" ? "nd-hair-r w-1/2 shrink-0" : "shrink-0")} />
                    <div className={cn("min-h-0 flex-1", bp === "mobile" && "nd-hair-t")}>
                      <Library />
                    </div>
                  </main>
                ) : (
                  <div className="min-h-0 min-w-0 flex-1">
                    <DockBody view={mobileView} />
                  </div>
                )}

                {bp === "desktop" && dock && (
                  <aside
                    className="nd-panel nd-hair-l w-[340px] shrink-0 border-y-0 border-r-0 xl:w-[380px]"
                    aria-label={DOCK_ITEMS.find((d) => d.id === dock)?.label}
                  >
                    <DockBody view={dock} />
                  </aside>
                )}
              </div>

              <Transport compact={bp === "mobile"} />

              {mobile && (
                <nav
                  aria-label="Sections"
                  className="nd-hair-t grid shrink-0 grid-cols-4 pb-safe"
                  style={{ background: "var(--nd-surface)" }}
                >
                  {(
                    [
                      ["play", "Play", ListMusic],
                      ["room", "Room", Users],
                      ["fx", "Effects", SlidersHorizontal],
                      ["chat", "Chat", MessageSquare],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMobileView(id)}
                      aria-current={mobileView === id}
                      className={cn(
                        "relative flex h-14 flex-col items-center justify-center gap-1",
                        mobileView === id ? "text-[var(--nd-accent)]" : "text-[var(--nd-text-faint)]"
                      )}
                    >
                      {mobileView === id && <span className="absolute inset-x-4 top-0 h-[2px] bg-[var(--nd-accent)]" />}
                      <Icon className="size-[18px]" />
                      <span className="nd-label !text-[9px] !text-current">{label}</span>
                    </button>
                  ))}
                </nav>
              )}
            </div>
          </>
        )}

        <SettingsDialog
          open={settings.open}
          tab={settings.tab}
          onTab={(tab) => setSettings((s) => ({ ...s, tab }))}
          onOpenChange={(open) => setSettings((s) => ({ ...s, open }))}
        />

        <Dialog open={leaving} onOpenChange={setLeaving}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Leave room {formatCode(roomId)}?</DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                Music keeps playing for everyone else. You can rejoin with the same code. The room closes a minute after
                the last person leaves.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
              <button type="button" className="nd-btn nd-btn-ghost" onClick={() => setLeaving(false)}>
                Stay
              </button>
              <button type="button" className="nd-btn nd-btn-primary" onClick={leave}>
                Leave
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
