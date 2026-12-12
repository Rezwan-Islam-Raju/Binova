'use client';

import { useCallback, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { MoreVertical } from 'lucide-react';
import { useDismiss } from '@/hooks/useDismiss';
import { useModalA11y } from '@/hooks/useModalA11y';
import { cn } from '@/lib/utils';
import { SubmitButton } from './Button';
import { alertErrorClass, iconButtonClass, primaryButtonClass, secondaryButtonClass } from './styles';

/* ---------- Form modal: bottom sheet on mobile, centered on larger screens ---------- */
export function FormDialog({
    title,
    description,
    busy,
    error,
    submitLabel,
    closeLabel = 'Close',
    busyLabel = 'Saving…',
    size = 'md',
    onSubmit,
    onClose,
    children,
}: {
    title: string;
    description: string;
    busy: boolean;
    error: string | null;
    submitLabel: string;
    closeLabel?: string;
    busyLabel?: string;
    size?: 'md' | 'lg';
    onSubmit: (event: FormEvent) => void;
    onClose: () => void;
    children: ReactNode;
}) {
    useModalA11y(true, onClose, { busy });

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-end justify-center bg-sb-overlay sm:items-center sm:px-4"
            onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="form-dialog-title"
                onSubmit={onSubmit}
                className={cn(
                    'max-h-[92dvh] w-full overflow-y-auto border border-sb-border bg-sb-card p-5 sm:p-6',
                    size === 'lg' ? 'max-w-2xl' : 'max-w-lg',
                )}
            >
                <h2 id="form-dialog-title" className="m-0 font-display text-[20px] font-semibold tracking-[-0.03em] text-sb-text">
                    {title}
                </h2>
                <p className="m-0 mt-1 text-[14px] text-sb-muted">{description}</p>
                <div className="mt-5 grid gap-4">{children}</div>
                {error ? (
                    <p role="alert" className={cn(alertErrorClass, 'mt-4')}>
                        {error}
                    </p>
                ) : null}
                <div className="mt-5 flex flex-wrap justify-end gap-2.5">
                    <button type="button" disabled={busy} onClick={onClose} className={secondaryButtonClass}>
                        {closeLabel}
                    </button>
                    <SubmitButton processing={busy} processingLabel={busyLabel} className={primaryButtonClass}>
                        {submitLabel}
                    </SubmitButton>
                </div>
            </form>
        </div>
    );
}

/* ---------- Confirmation dialog (delete, etc.) ---------- */
export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    busy = false,
    onConfirm,
    onCancel,
}: {
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    const handleClose = useCallback(() => {
        if (!busy) onCancel();
    }, [busy, onCancel]);

    useModalA11y(open, handleClose, { busy, lockScroll: false });

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-sb-overlay px-4"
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
                className="w-full max-w-md rounded-none border border-sb-border bg-sb-card p-6"
            >
                <h3 id="confirm-dialog-title" className="m-0 text-[18px] font-semibold text-sb-text">
                    {title}
                </h3>
                <p id="confirm-dialog-description" className="m-0 mt-2 text-[13px] leading-relaxed text-sb-muted">
                    {description}
                </p>
                <div className="mt-5 flex justify-end gap-2.5">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onCancel}
                        className="h-10 rounded-none border border-sb-text/20 px-4 font-mono text-[12px] tracking-[0.06em] text-sb-text uppercase transition hover:border-sb-text/40 disabled:opacity-60"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onConfirm}
                        className={cn(
                            'h-10 rounded-none px-4 font-mono text-[12px] tracking-[0.06em] text-sb-paper-ink uppercase transition disabled:opacity-60',
                            danger ? 'bg-sb-danger hover:bg-sb-danger-hover' : 'bg-sb-brand hover:bg-sb-brand-hover',
                        )}
                    >
                        {busy ? 'Working…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------- ⋮ actions menu (in every table row) ---------- */
export type MenuAction = { label: string; onSelect: () => void; danger?: boolean; disabled?: boolean };

const menuItemClass = 'block w-full px-3.5 py-3 text-left font-mono text-[12px] tracking-[0.06em] uppercase transition hover:bg-sb-elevated disabled:opacity-60';

export function ActionsMenu({ actions, label = 'Actions', busy = false }: { actions: MenuAction[]; label?: string; busy?: boolean }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const close = useCallback(() => setOpen(false), []);
    useDismiss(rootRef, open, close);

    return (
        <div ref={rootRef} className={cn('relative flex justify-end', open && 'z-[100]')}>
            <button
                type="button"
                aria-label={label}
                aria-expanded={open}
                aria-haspopup="menu"
                disabled={busy}
                onClick={() => setOpen((v) => !v)}
                className={iconButtonClass}
            >
                <MoreVertical className="h-4 w-4" />
            </button>
            {open ? (
                <div role="menu" className="absolute top-full right-0 z-[100] mt-1 min-w-[168px] rounded-none border border-sb-border bg-sb-card py-1">
                    {actions.map((action) => (
                        <button
                            key={action.label}
                            type="button"
                            role="menuitem"
                            disabled={action.disabled || busy}
                            onClick={() => {
                                setOpen(false);
                                action.onSelect();
                            }}
                            className={cn(menuItemClass, action.danger ? 'text-sb-danger hover:bg-sb-danger-bg' : 'text-sb-text')}
                        >
                            {action.label}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
