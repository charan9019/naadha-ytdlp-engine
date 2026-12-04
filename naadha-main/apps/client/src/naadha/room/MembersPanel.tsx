"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useClientId } from "@/hooks/useClientId";
import { cn } from "@/lib/utils";
import { useGlobalStore } from "@/store/global";
import { sendWSRequest } from "@/utils/ws";
import { ClientActionEnum, ClientDataType, PlaybackControlsPermissionsEnum } from "@beatsync/shared";
import { Crown, MoreVertical, ShieldCheck, ShieldOff, Users } from "lucide-react";
import { Dot, SectionHead } from "../ui/kit";
import { SyncReadout } from "./SyncReadout";
import { Volume } from "./Volume";
import { InviteButtons, formatCode } from "./Invite";
import { useRoomStore } from "@/store/room";

const initials = (name: string) =>
  name
    .split(/[\s_-]+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const link = (rtt: number): { tone: "ok" | "warn" | "bad"; label: string } =>
  rtt < 80
    ? { tone: "ok", label: "Strong" }
    : rtt < 200
      ? { tone: "warn", label: "Fair" }
      : { tone: "bad", label: "Weak" };

function Member({ c, me, iAmAdmin }: { c: ClientDataType; me: boolean; iAmAdmin: boolean }) {
  const setAdmin = useGlobalStore((s) => s.setAdminStatus);
  const l = link(c.rtt);
  const place = c.location ? [c.location.city, c.location.country].filter(Boolean).join(", ") : "Location unknown";
  return (
    <li className="group flex items-center gap-3 border-b border-[var(--nd-line)] px-[var(--nd-pad)] py-2.5">
      <div
        className={cn(
          "relative grid size-8 shrink-0 place-items-center border font-mono text-[11px]",
          me
            ? "border-[var(--nd-accent)] text-[var(--nd-accent)]"
            : "border-[var(--nd-line-strong)] text-[var(--nd-text-dim)]"
        )}
      >
        {initials(c.username)}
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[var(--nd-surface)] p-[2px]">
          <Dot tone={l.tone} />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[13px] font-medium">
          <span className="truncate">{c.username}</span>
          {me && <span className="nd-label !text-[9px] !text-[var(--nd-accent)]">You</span>}
          {c.isAdmin && (
            <Crown className="size-3 shrink-0 text-[var(--nd-warn)]" fill="currentColor" aria-label="Admin" />
          )}
        </div>
        <div className="nd-label mt-0.5 truncate !text-[9px]">
          {place} · {Math.round(c.rtt)}ms · {l.label}
        </div>
      </div>
      {iAmAdmin && !me && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="nd-icon-btn !size-7" aria-label={`Options for ${c.username}`}>
              <MoreVertical className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onSelect={() => setAdmin(c.clientId, !c.isAdmin)}>
              {c.isAdmin ? <ShieldOff className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
              {c.isAdmin ? "Remove admin" : "Make admin"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}

function Permissions() {
  const user = useGlobalStore((s) => s.currentUser);
  const socket = useGlobalStore((s) => s.socket);
  const perm = useGlobalStore((s) => s.playbackControlsPermissions);
  const adminOnly = perm === PlaybackControlsPermissionsEnum.enum.ADMIN_ONLY;
  const can = !!user?.isAdmin;
  const set = (admin: boolean) => {
    if (!socket || !can || admin === adminOnly) return;
    sendWSRequest({
      ws: socket,
      request: {
        type: ClientActionEnum.enum.SET_PLAYBACK_CONTROLS,
        permissions: admin
          ? PlaybackControlsPermissionsEnum.enum.ADMIN_ONLY
          : PlaybackControlsPermissionsEnum.enum.EVERYONE,
      },
    });
  };
  const opt = (admin: boolean, label: string, hint: string) => {
    const on = adminOnly === admin;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        disabled={!can}
        onClick={() => set(admin)}
        className={cn(
          "flex-1 border px-3 py-2 text-left transition-colors",
          on
            ? "border-[var(--nd-accent)] bg-[rgb(var(--nd-accent-rgb)/0.08)]"
            : "border-[var(--nd-line)] hover:border-[var(--nd-line-strong)]",
          !can && "cursor-not-allowed opacity-60"
        )}
      >
        <div className={cn("text-xs font-semibold", on && "text-[var(--nd-accent)]")}>{label}</div>
        <div className="nd-label mt-0.5 !text-[9px] !normal-case !tracking-normal">{hint}</div>
      </button>
    );
  };
  return (
    <div className="px-[var(--nd-pad)] pb-4">
      <div role="radiogroup" aria-label="Who can control playback" className="flex gap-2">
        {opt(false, "Everyone", "All can play and skip")}
        {opt(true, "Admins", "Only admins control")}
      </div>
      {!can && <p className="mt-2 text-[11px] text-[var(--nd-text-faint)]">Only a room admin can change this.</p>}
    </div>
  );
}

export function MembersPanel() {
  const { clientId } = useClientId();
  const clients = useGlobalStore((s) => s.connectedClients);
  const me = useGlobalStore((s) => s.currentUser);
  const roomId = useRoomStore((s) => s.roomId);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto scrollbar-thin">
      <SectionHead
        title="Room"
        right={
          <div className="flex items-center">
            <InviteButtons />
          </div>
        }
      />
      <div className="px-[var(--nd-pad)] pb-4">
        <div className="font-mono text-3xl font-semibold tracking-[0.16em] text-[var(--nd-text)]">
          {formatCode(roomId)}
        </div>
        <div className="nd-label mt-1 !text-[9px]">Share this code to bring devices in</div>
      </div>

      <SectionHead title="Who controls playback" className="nd-hair-t" />
      <Permissions />

      <SectionHead
        title={`Devices · ${clients.length}`}
        className="nd-hair-t border-b border-[var(--nd-line)]"
        right={<Users className="size-3.5 text-[var(--nd-text-faint)]" />}
      />
      <ul>
        {clients.map((c) => (
          <Member key={c.clientId} c={c} me={c.clientId === clientId} iAmAdmin={!!me?.isAdmin} />
        ))}
      </ul>
      <p className="px-[var(--nd-pad)] py-3 text-[11px] leading-relaxed text-[var(--nd-text-faint)]">
        Locations are estimated from IP addresses and can be wrong.
      </p>

      <div className="mt-auto lg:hidden">
        <SectionHead title="This device" className="nd-hair-t" />
        <div className="grid gap-3 px-[var(--nd-pad)] pb-4">
          <Volume wide />
          <SyncReadout expanded />
        </div>
      </div>
    </div>
  );
}
