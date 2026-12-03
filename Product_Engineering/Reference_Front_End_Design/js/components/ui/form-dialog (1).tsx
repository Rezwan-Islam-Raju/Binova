import { useModalA11y } from '@/config/useModalA11y';
import { cn } from '@/lib/utils';
import type { FormEvent, ReactNode } from 'react';
import { secondaryButtonClass, submitButtonClass } from './styles';
import { SubmitButton } from './submit-button';

export function FormDialog({
    title,
    description,
    busy,
    error,
    submitLabel,
    closeLabel = 'Close',
    busyLabel = 'Saving…',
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
    onSubmit: (event: FormEvent) => void;
    onClose: () => void;
    children: ReactNode;
}) {
    useModalA11y(true, onClose, { busy });

    return (
        <div
            role="presentation"
            className="bg-hj-overlay fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4"
            onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="form-dialog-title"
                onSubmit={onSubmit}
                className="border-hj-border bg-hj-card max-h-[92dvh] w-full max-w-lg overflow-y-auto border p-5 sm:p-6"
            >
                <h2 id="form-dialog-title" className="font-display text-hj-text m-0 text-[20px] font-semibold tracking-[-0.03em]">
                    {title}
                </h2>
                <p className="text-hj-muted m-0 mt-1 text-[14px]">{description}</p>
                <div className="mt-5 grid gap-4">{children}</div>
                {error && (
                    <p role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft m-0 mt-4 border px-3.5 py-2.5 text-[14px]">
                        {error}
                    </p>
                )}
                <div className="mt-5 flex flex-wrap justify-end gap-2.5">
                    <button type="button" disabled={busy} onClick={onClose} className={secondaryButtonClass}>
                        {closeLabel}
                    </button>
                    <SubmitButton processing={busy} processingLabel={busyLabel} className={cn(submitButtonClass, 'w-auto sm:h-11')}>
                        {submitLabel}
                    </SubmitButton>
                </div>
            </form>
        </div>
    );
}
