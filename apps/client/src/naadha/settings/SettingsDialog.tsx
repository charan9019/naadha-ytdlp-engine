"use client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SOCIAL_LINKS } from "@/constants";
import { Mark } from "../ui/Logo";
import { AudioPanel } from "./AudioPanel";
import { ShortcutsPanel } from "./ShortcutsPanel";
import { ThemePanel } from "./ThemePanel";

export type SettingsTab = "appearance" | "audio" | "keys" | "about";

export function SettingsDialog({
  open,
  onOpenChange,
  tab = "appearance",
  onTab,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tab?: SettingsTab;
  onTab?: (t: SettingsTab) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] flex-col gap-0 p-0 sm:max-w-2xl" showCloseButton>
        <div className="shrink-0 px-6 pb-3 pt-5">
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription className="mt-1.5 text-xs">
            Changes apply instantly and are saved on this device.
          </DialogDescription>
        </div>
        <Tabs
          value={tab}
          onValueChange={(v) => onTab?.(v as SettingsTab)}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <TabsList className="shrink-0 px-3">
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="audio">Audio</TabsTrigger>
            <TabsTrigger value="keys">Keys</TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-6 py-5">
            <TabsContent value="appearance">
              <ThemePanel />
            </TabsContent>
            <TabsContent value="audio">
              <AudioPanel />
            </TabsContent>
            <TabsContent value="keys">
              <ShortcutsPanel />
            </TabsContent>
            <TabsContent value="about">
              <div className="grid gap-4 text-xs leading-relaxed text-[var(--nd-text-dim)]">
                <div className="flex items-center gap-3 text-[var(--nd-text)]">
                  <Mark className="size-10" />
                  <div>
                    <div className="text-sm font-semibold tracking-[0.3em]">NAADHA</div>
                    <div className="nd-label mt-1">Listen together, in perfect time</div>
                  </div>
                </div>
                <p>
                  NAADHA keeps every device in one room on the same beat. Each device syncs its clock with the server,
                  and play and pause are scheduled for the same moment in the future.
                </p>
                <p>
                  The synchronization engine is based on the open-source{" "}
                  <a
                    className="text-[var(--nd-accent)] underline underline-offset-2"
                    href={SOCIAL_LINKS.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Beatsync
                  </a>{" "}
                  project (MIT license). The interface is original to NAADHA.
                </p>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
