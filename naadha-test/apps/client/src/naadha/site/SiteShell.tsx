"use client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/player/library";
import { usePlayer } from "@/player/store";
import { useGlobalStore } from "@/store/global";
import { Library, ListMusic, ListOrdered, Radio, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SettingsDialog, SettingsTab } from "../settings/SettingsDialog";
import { Logo, Mark } from "../ui/Logo";
import { Tip } from "../ui/kit";
import { FullPlayer } from "./FullPlayer";
import { MiniPlayer } from "./MiniPlayer";

const NAV = [
  { href: "/", label: "Library", Icon: Library },
  { href: "/playlists", label: "Playlists", Icon: ListMusic },
  { href: "/queue", label: "Queue", Icon: ListOrdered },
  { href: "/rooms", label: "Rooms", Icon: Radio },
] as const;

const isActive = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(href + "/");

/** Keyboard control for the main site. Rooms have their own set; these are not mounted there. */
function useSiteHotkeys(openSettings: (t?: SettingsTab) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable)) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      if (t?.getAttribute("role") === "slider" && e.key.startsWith("Arrow")) return;
      if (t?.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
      const p = usePlayer.getState();
      switch (e.key) {
        case " ":
          e.preventDefault();
          void p.togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          void p.seek(p.getPosition() + (e.shiftKey ? 15 : 5));
          break;
        case "ArrowLeft":
          e.preventDefault();
          void p.seek(p.getPosition() - (e.shiftKey ? 15 : 5));
          break;
        case "ArrowUp":
          e.preventDefault();
          p.setVolume(p.volume + 0.05);
          break;
        case "ArrowDown":
          e.preventDefault();
          p.setVolume(p.volume - 0.05);
          break;
        case "]":
          void p.next();
          break;
        case "[":
          void p.prev();
          break;
        case "m":
        case "M":
          p.toggleMute();
          break;
        case "s":
        case "S":
          p.toggleShuffle();
          break;
        case "r":
        case "R":
          p.cycleRepeat();
          break;
        case "f":
        case "F":
          p.setFull(!p.fullOpen);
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
  }, [openSettings]);
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [settings, setSettings] = useState<{ open: boolean; tab: SettingsTab }>({ open: false, tab: "appearance" });
  const ready = useLibrary((s) => s.ready);
  const tracks = useLibrary((s) => s.tracks);

  useEffect(() => {
    usePlayer.getState().init();
    void useLibrary.getState().load();
    // Coming back from a room: make sure the room's audio and socket are fully closed.
    const g = useGlobalStore.getState();
    if (g.isPlaying || g.socket) g.resetStore();
  }, []);

  // Drop queue entries whose files no longer exist (only after the library has loaded)
  useEffect(() => {
    if (ready) usePlayer.getState().reconcile(new Set(tracks.map((t) => t.id)));
  }, [ready, tracks]);

  useSiteHotkeys((tab = "appearance") => setSettings({ open: true, tab }));

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-dvh w-full overflow-hidden bg-[var(--nd-bg)] text-[var(--nd-text)]">
        {/* Side navigation (tablet and desktop) */}
        <nav
          aria-label="Main"
          className="nd-hair-r hidden shrink-0 flex-col py-4 md:flex md:w-[var(--nd-rail)] lg:w-52"
        >
          <Link
            href="/"
            aria-label="NAADHA home"
            className="mb-6 flex items-center justify-center px-4 lg:justify-start"
          >
            <Mark className="size-8 lg:hidden" />
            <Logo className="hidden lg:inline-flex" />
          </Link>
          <div className="flex flex-col gap-0.5 px-2">
            {NAV.map(({ href, label, Icon }) => {
              const on = isActive(path, href);
              return (
                <Tip key={href} label={label} side="right">
                  <Link
                    href={href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center justify-center gap-3 px-3 text-[13px] font-medium transition-colors lg:justify-start",
                      on
                        ? "bg-[rgb(var(--nd-accent-rgb)/0.08)] text-[var(--nd-accent)]"
                        : "text-[var(--nd-text-dim)] hover:bg-[rgb(var(--nd-text-rgb)/0.04)] hover:text-[var(--nd-text)]"
                    )}
                  >
                    {on && <span className="absolute inset-y-2 left-0 w-[2px] bg-[var(--nd-accent)]" />}
                    <Icon className="size-[18px] shrink-0" />
                    <span className="hidden lg:inline">{label}</span>
                  </Link>
                </Tip>
              );
            })}
          </div>
          <div className="mt-auto px-2">
            <Tip label="Settings" kbd="," side="right">
              <button
                type="button"
                onClick={() => setSettings({ open: true, tab: "appearance" })}
                aria-label="Settings"
                className="flex h-10 w-full items-center justify-center gap-3 px-3 text-[13px] font-medium text-[var(--nd-text-dim)] transition-colors hover:bg-[rgb(var(--nd-text-rgb)/0.04)] hover:text-[var(--nd-text)] lg:justify-start"
              >
                <Settings2 className="size-[18px] shrink-0" />
                <span className="hidden lg:inline">Settings</span>
              </button>
            </Tip>
          </div>
        </nav>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Phone top bar */}
          <header className="nd-hair-b flex h-11 shrink-0 items-center justify-between px-3 md:hidden">
            <Link href="/" aria-label="NAADHA home">
              <Logo />
            </Link>
            <button
              type="button"
              className="nd-icon-btn"
              aria-label="Settings"
              onClick={() => setSettings({ open: true, tab: "appearance" })}
            >
              <Settings2 className="size-4" />
            </button>
          </header>

          <main className="nd-ambient min-h-0 flex-1 overflow-y-auto scrollbar-thin">{children}</main>

          <MiniPlayer />

          {/* Phone bottom navigation */}
          <nav
            aria-label="Sections"
            className="nd-hair-t grid shrink-0 grid-cols-4 pb-safe md:hidden"
            style={{ background: "var(--nd-surface)" }}
          >
            {NAV.map(({ href, label, Icon }) => {
              const on = isActive(path, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "relative flex h-14 flex-col items-center justify-center gap-1",
                    on ? "text-[var(--nd-accent)]" : "text-[var(--nd-text-faint)]"
                  )}
                >
                  {on && <span className="absolute inset-x-4 top-0 h-[2px] bg-[var(--nd-accent)]" />}
                  <Icon className="size-[18px]" />
                  <span className="nd-label !text-[9px] !text-current">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <FullPlayer />
        <SettingsDialog
          open={settings.open}
          tab={settings.tab}
          onTab={(tab) => setSettings((s) => ({ ...s, tab }))}
          onOpenChange={(open) => setSettings((s) => ({ ...s, open }))}
        />
      </div>
    </TooltipProvider>
  );
}
