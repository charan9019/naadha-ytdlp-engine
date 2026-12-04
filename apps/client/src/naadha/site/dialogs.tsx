"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useState } from "react";

type Field = { key: string; label: string; value: string; max?: number };

/** Mounted only while the dialog is open, so its inputs always start from the current values. */
function PromptBody({
  title,
  description,
  fields,
  submitLabel,
  onSubmit,
  onClose,
}: {
  title: string;
  description?: string;
  fields: Field[];
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => void | Promise<void>;
  onClose: () => void;
}) {
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.value]))
  );
  const submit = async () => {
    await onSubmit(vals);
    onClose();
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? "text-xs" : "sr-only"}>{description ?? title}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-3">
        {fields.map((f, i) => (
          <label key={f.key} className="grid gap-1">
            <span className="nd-label">{f.label}</span>
            <input
              autoFocus={i === 0}
              value={vals[f.key] ?? ""}
              maxLength={f.max ?? 120}
              onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              className="h-9 border border-[var(--nd-line-strong)] bg-transparent px-3 text-sm outline-none focus:border-[var(--nd-accent)]"
            />
          </label>
        ))}
      </div>
      <DialogFooter className="gap-2">
        <button type="button" className="nd-btn nd-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="nd-btn nd-btn-primary" onClick={submit}>
          {submitLabel}
        </button>
      </DialogFooter>
    </>
  );
}

export function PromptDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  submitLabel = "Save",
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  submitLabel?: string;
  fields: Field[];
  onSubmit: (values: Record<string, string>) => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <PromptBody
          title={title}
          description={description}
          fields={fields}
          submitLabel={submitLabel}
          onSubmit={onSubmit}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <button type="button" className="nd-btn nd-btn-ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            className="nd-btn nd-btn-primary"
            onClick={async () => {
              await onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
