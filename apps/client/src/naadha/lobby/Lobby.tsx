"use client";
import { fetchActiveRooms } from "@/lib/api";
import { generateName } from "@/lib/randomNames";
import { validateFullRoomId } from "@/lib/room";
import { useRoomStore } from "@/store/room";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Plus, Settings2, Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SettingsDialog, SettingsTab } from "../settings/SettingsDialog";
import { Dot, Tip } from "../ui/kit";
import { Logo } from "../ui/Logo";
import { CodeInput } from "./CodeInput";
import { NeedleField } from "./NeedleField";

export function Lobby() {
  const router = useRouter();
  const username = useRoomStore((s) => s.username);
  const setUsername = useRoomStore((s) => s.setUsername);
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState<"" | "join" | "create">("");
  const [settings, setSettings] = useState<{ open: boolean; tab: SettingsTab }>({ open: false, tab: "appearance" });

  useEffect(() => {
    if (!useRoomStore.getState().username) setUsername(generateName());
  }, [setUsername]);

  const { data: live } = useQuery({ queryKey: ["active-rooms"], queryFn: fetchActiveRooms, refetchInterval: 4000 });

  const join = () => {
    if (!validateFullRoomId(code)) {
      setBad(true);
      return;
    }
    setBusy("join");
    router.push(`/room/${code}`);
  };
  const create = () => {
    setBusy("create");
    router.push(`/room/${Math.floor(100000 + Math.random() * 900000)}`);
  };

  return (
    <TooltipProvider>
      <div className="relative grid min-h-full grid-rows-[auto_1fr_auto] bg-[var(--nd-bg)] text-[var(--nd-text)] lg:grid-cols-[1.15fr_1fr] lg:grid-rows-1">
        {/* Brand side */}
        <section className="nd-ambient nd-hair-b relative hidden overflow-hidden lg:flex lg:flex-col lg:border-b-0 lg:border-r lg:border-[var(--nd-line)]">
          <div className="p-8">
            <Logo animate />
          </div>
          <div className="relative min-h-0 flex-1">
            <NeedleField />
          </div>
          <div className="relative p-8 pt-0">
            <h2 className="max-w-md text-4xl font-semibold leading-[1.05] tracking-tight xl:text-5xl">
              Every device,
              <br />
              one beat.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--nd-text-dim)]">
              Open a room, share the code, and phones, laptops and speakers play the same moment together.
            </p>
          </div>
        </section>

        {/* Mobile header */}
        <header className="flex items-center justify-between px-5 py-4 lg:hidden">
          <Logo animate />
        </header>

        {/* Console */}
        <main className="flex items-center justify-center px-5 py-8 lg:px-12">
          <div className="nd-rise w-full max-w-[26rem]">
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-2" role="status">
                <Dot tone={live && live > 0 ? "ok" : "idle"} pulse={!!live} />
                <span className="nd-label">{live && live > 0 ? `${live} listening now` : "Ready"}</span>
              </div>
              <Tip label="Appearance and settings">
                <button
                  type="button"
                  className="nd-icon-btn"
                  aria-label="Settings"
                  onClick={() => setSettings({ open: true, tab: "appearance" })}
                >
                  <Settings2 className="size-4" />
                </button>
              </Tip>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight">Join a room</h1>
            <p className="mb-5 mt-1.5 text-[13px] text-[var(--nd-text-dim)]">Type the 6-digit code from the host.</p>
            <CodeInput
              value={code}
              onChange={(v) => {
                setCode(v);
                setBad(false);
              }}
              onSubmit={join}
              invalid={bad}
            />
            <div className="mt-1.5 h-4 text-[11px] text-[var(--nd-bad)]" role="alert">
              {bad ? "That is not a full 6-digit code." : ""}
            </div>
            <button
              type="button"
              onClick={join}
              disabled={busy !== "" || code.length < 6}
              className="nd-btn nd-btn-primary nd-notch-sm mt-2 h-11 w-full !rounded-none text-[12px] uppercase tracking-[0.18em]"
            >
              {busy === "join" ? "Joining" : "Join room"} <ArrowRight className="size-4" />
            </button>

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-[var(--nd-line)]" />
              <span className="nd-label">or</span>
              <span className="h-px flex-1 bg-[var(--nd-line)]" />
            </div>

            <button
              type="button"
              onClick={create}
              disabled={busy !== ""}
              className="nd-btn nd-btn-ghost h-11 w-full text-[12px] uppercase tracking-[0.18em]"
            >
              <Plus className="size-4" /> {busy === "create" ? "Opening" : "Start a new room"}
            </button>
            <p className="mt-2 text-center text-[11px] text-[var(--nd-text-faint)]">
              You become the admin and choose who controls playback.
            </p>

            <div className="nd-hair-t mt-8 flex items-center gap-3 pt-4">
              <div className="min-w-0 flex-1">
                <div className="nd-label !text-[9px]">Joining as</div>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value.slice(0, 24))}
                  aria-label="Your display name"
                  spellCheck={false}
                  className="mt-0.5 w-full border-0 border-b border-transparent bg-transparent py-0.5 text-sm font-medium outline-none hover:border-[var(--nd-line-strong)] focus:border-[var(--nd-accent)]"
                />
              </div>
              <Tip label="New random name">
                <button
                  type="button"
                  className="nd-icon-btn"
                  aria-label="Random name"
                  onClick={() => setUsername(generateName())}
                >
                  <Shuffle className="size-4" />
                </button>
              </Tip>
            </div>
          </div>
        </main>

        <footer className="px-5 py-4 text-center lg:col-start-2 lg:text-right lg:absolute lg:bottom-0 lg:right-0 lg:px-12">
          <span className="nd-label !text-[9px]">Sync engine based on open-source Beatsync</span>
        </footer>
      </div>
      <SettingsDialog
        open={settings.open}
        tab={settings.tab}
        onTab={(tab) => setSettings((s) => ({ ...s, tab }))}
        onOpenChange={(open) => setSettings((s) => ({ ...s, open }))}
      />
    </TooltipProvider>
  );
}
