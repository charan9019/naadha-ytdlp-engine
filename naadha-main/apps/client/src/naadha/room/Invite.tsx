"use client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRoomStore } from "@/store/room";
import { Check, Copy, QrCode } from "lucide-react";
import QRCodeLib from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Tip } from "../ui/kit";

const roomUrl = () => {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.searchParams.delete("admin");
  return url.toString();
};

export const formatCode = (id: string) => (id.length === 6 ? `${id.slice(0, 3)} ${id.slice(3)}` : id);

/** Copies the invite link. Falls back to a selectable field on plain-HTTP pages. */
export async function copyInvite(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(roomUrl());
    toast.success("Invite link copied");
    return true;
  } catch {
    toast.error("Could not copy. Open the invite window and copy it by hand.");
    return false;
  }
}

export function InviteButtons() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <>
      <Tip label="Copy invite link">
        <button
          type="button"
          className="nd-icon-btn"
          aria-label="Copy invite link"
          onClick={async () => {
            if (await copyInvite()) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }
          }}
        >
          {copied ? <Check className="size-4 text-[var(--nd-ok)]" /> : <Copy className="size-4" />}
        </button>
      </Tip>
      <Tip label="Invite window">
        <button type="button" className="nd-icon-btn" aria-label="Show invite window" onClick={() => setOpen(true)}>
          <QrCode className="size-4" />
        </button>
      </Tip>
      <InviteDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const roomId = useRoomStore((s) => s.roomId);
  const [qr, setQr] = useState("");
  const url = roomUrl();

  useEffect(() => {
    if (!open || !url) return;
    const css = getComputedStyle(document.documentElement);
    QRCodeLib.toDataURL(url, {
      margin: 1,
      scale: 8,
      errorCorrectionLevel: "M",
      color: { dark: css.getPropertyValue("--nd-text").trim() || "#fff", light: "#00000000" },
    }).then(setQr, () => setQr(""));
  }, [open, url]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite to room</DialogTitle>
          <DialogDescription className="text-xs">
            Anyone with the code or link joins this exact session.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5">
          <div className="flex items-end justify-between border-b border-[var(--nd-line)] pb-3">
            <div>
              <div className="nd-label mb-1">Room code</div>
              <div className="font-mono text-4xl font-semibold tracking-[0.18em] text-[var(--nd-accent)]">
                {formatCode(roomId)}
              </div>
            </div>
            <button
              type="button"
              className="nd-btn nd-btn-ghost"
              onClick={() =>
                navigator.clipboard?.writeText(roomId).then(
                  () => toast.success("Code copied"),
                  () => toast.error("Could not copy")
                )
              }
            >
              <Copy className="size-3.5" /> Code
            </button>
          </div>
          <div className="grid place-items-center">
            <div className="nd-marks grid size-48 place-items-center border border-[var(--nd-line)] p-2">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR code for this room" className="size-full" />
              ) : (
                <span className="nd-label">Making QR</span>
              )}
            </div>
          </div>
          <div className="flex items-stretch gap-2">
            <input
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Invite link"
              className="min-w-0 flex-1 border border-[var(--nd-line)] bg-transparent px-3 font-mono text-xs text-[var(--nd-text-dim)] outline-none focus:border-[var(--nd-accent)]"
            />
            <button type="button" className="nd-btn nd-btn-primary" onClick={() => copyInvite()}>
              Copy link
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
