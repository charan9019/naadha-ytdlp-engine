"use client";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { Toaster } from "sonner";

/**
 * NAADHA notifications: flat hairline slabs with a status edge.
 * Every existing `toast(...)` call in the app uses this look automatically.
 */
export function NdToaster() {
  return (
    <Toaster
      position="bottom-right"
      // Above the player bar, so a toast never covers a page button or the status bar
      offset={{ bottom: 112, right: 16 }}
      mobileOffset={{ bottom: 172, left: 12, right: 12 }}
      gap={8}
      icons={{
        success: <CheckCircle2 className="size-4 text-[var(--nd-ok)]" />,
        error: <XCircle className="size-4 text-[var(--nd-bad)]" />,
        warning: <AlertTriangle className="size-4 text-[var(--nd-warn)]" />,
        info: <Info className="size-4 text-[var(--nd-accent)]" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "nd-rise relative flex w-[340px] max-w-[92vw] items-start gap-3 border border-[var(--nd-line-strong)] bg-[var(--nd-surface)] py-3 pl-4 pr-3 text-[13px] text-[var(--nd-text)] shadow-[0_18px_50px_rgba(0,0,0,0.45)] rounded-[var(--r-md)] before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-[var(--nd-accent)] data-[type=error]:before:bg-[var(--nd-bad)] data-[type=success]:before:bg-[var(--nd-ok)] data-[type=warning]:before:bg-[var(--nd-warn)]",
          title: "font-medium leading-snug",
          description: "mt-0.5 text-xs text-[var(--nd-text-dim)]",
          icon: "mt-0.5 shrink-0",
          actionButton: "nd-btn nd-btn-primary !h-7 !px-2.5 !text-[11px]",
          cancelButton: "nd-btn nd-btn-ghost !h-7 !px-2.5 !text-[11px]",
          closeButton: "!bg-[var(--nd-surface)] !border-[var(--nd-line-strong)] !text-[var(--nd-text-dim)]",
        },
      }}
    />
  );
}
