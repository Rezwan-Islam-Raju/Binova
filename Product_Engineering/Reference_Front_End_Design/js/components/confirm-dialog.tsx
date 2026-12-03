import { useCallback } from "react";
import { useModalA11y } from "@/config/useModalA11y";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const handleClose = useCallback(() => {
    if (!busy) onCancel();
  }, [busy, onCancel]);

  useModalA11y(open, handleClose, { busy, lockScroll: false });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-hj-overlay px-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-md rounded-none border border-hj-border bg-hj-card p-6"
      >
        <h3
          id="confirm-dialog-title"
          className="text-[18px] font-semibold text-hj-text"
        >
          {title}
        </h3>
        <p
          id="confirm-dialog-description"
          className="mt-2 text-[13px] leading-relaxed text-hj-muted"
        >
          {description}
        </p>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-10 rounded-none border border-hj-text/20 px-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text transition hover:border-hj-text/40 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`h-10 rounded-none px-4 font-mono text-[12px] uppercase tracking-[0.06em] transition disabled:opacity-60 ${
              danger
                ? "bg-hj-danger text-hj-paper-ink hover:bg-hj-danger-hover"
                : "bg-hj-brand text-hj-paper-ink hover:bg-hj-brand-hover"
            }`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
