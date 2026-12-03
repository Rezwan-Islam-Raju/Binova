import { useRole } from '@/config/useRole';
import { copyLink } from '@/lib/clipboard';
import { plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { MoreVertical } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export type JobRowAction = 'publish' | 'close' | 'archive' | 'delete';

type MenuJob = { id: number; slug: string; status: string };

export function publicJobUrl(job: { id: number; slug: string }) {
    return route('careers.show', `${job.id}-${job.slug}`);
}

export function jobActionCopy(action: JobRowAction, job: { title: string; status?: string; applications_count?: number | null }) {
    const name = `"${job.title}"`;
    const applicants = job.applications_count ?? 0;
    switch (action) {
        case 'publish':
            return job.status === 'closed'
                ? {
                      title: 'Reopen job?',
                      description: `Reopen ${name} so candidates can apply again.`,
                      confirmLabel: 'Reopen',
                      danger: false,
                      done: 'Job reopened.',
                  }
                : {
                      title: 'Publish job?',
                      description: `Publish ${name} so it appears on your careers page.`,
                      confirmLabel: 'Publish',
                      danger: false,
                      done: 'Job published.',
                  };
        case 'close':
            return {
                title: 'Close job?',
                description: `Close ${name}? Candidates can no longer apply, and your current applicants stay.`,
                confirmLabel: 'Close job',
                danger: false,
                done: 'Job closed.',
            };
        case 'archive':
            return {
                title: 'Archive job?',
                description: `Archive ${name}? It moves to Archived and your applicants stay.`,
                confirmLabel: 'Archive',
                danger: false,
                done: 'Job archived.',
            };
        case 'delete':
            return applicants
                ? {
                      title: `Delete ${name} and ${plural(applicants, 'applicant')}?`,
                      description: `This permanently deletes ${plural(applicants, 'applicant')}, their CVs, notes and interview history. To stop new applications but keep your candidates, close or archive the job instead.`,
                      confirmLabel: 'Delete everything',
                      danger: true,
                      done: 'Job deleted.',
                  }
                : {
                      title: 'Delete job?',
                      description: `Delete ${name} permanently? This can't be undone.`,
                      confirmLabel: 'Delete',
                      danger: true,
                      done: 'Job deleted.',
                  };
    }
}

const itemClass =
    'block w-full px-3.5 py-3 text-left font-mono text-[12px] tracking-[0.06em] uppercase transition hover:bg-hj-elevated disabled:opacity-60';

export function JobActionsMenu({
    job,
    busy = false,
    onAction,
    onOpenChange,
}: {
    job: MenuJob;
    busy?: boolean;
    onAction: (action: JobRowAction) => void;
    onOpenChange?: (open: boolean) => void;
}) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const { canManage } = useRole();

    useEffect(() => {
        onOpenChange?.(open);
    }, [open, onOpenChange]);

    useEffect(() => {
        function onPointerDown(event: MouseEvent) {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') setOpen(false);
        }
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, []);

    const act = (action: JobRowAction) => () => {
        setOpen(false);
        onAction(action);
    };
    const live = job.status === 'published';

    return (
        <div ref={rootRef} className={cn('relative flex justify-end', open && 'z-[100]')}>
            <button
                type="button"
                aria-label="Job actions"
                aria-expanded={open}
                aria-haspopup="menu"
                disabled={busy}
                onClick={() => setOpen((value) => !value)}
                className="border-hj-text/20 text-hj-muted hover:border-hj-text/40 hover:text-hj-text flex size-9 items-center justify-center rounded-none border transition disabled:opacity-60 pointer-coarse:size-11"
            >
                <MoreVertical className="h-4 w-4" />
            </button>

            {open && (
                <div
                    role="menu"
                    className="border-hj-border bg-hj-card absolute top-full right-0 z-[100] mt-1 min-w-[168px] rounded-none border py-1"
                >
                    {job.status === 'draft' || job.status === 'closed' ? (
                        <button type="button" role="menuitem" disabled={busy} onClick={act('publish')} className={cn(itemClass, 'text-hj-text')}>
                            {job.status === 'closed' ? 'Reopen' : 'Publish'}
                        </button>
                    ) : null}
                    <Link href={route('jobs.edit', job.id)} role="menuitem" onClick={() => setOpen(false)} className={cn(itemClass, 'text-hj-text')}>
                        Edit
                    </Link>
                    {live ? (
                        <>
                            <a
                                href={publicJobUrl(job)}
                                target="_blank"
                                rel="noreferrer"
                                role="menuitem"
                                onClick={() => setOpen(false)}
                                className={cn(itemClass, 'text-hj-text')}
                            >
                                View public page
                            </a>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setOpen(false);
                                    void copyLink(publicJobUrl(job), 'Job link copied.');
                                }}
                                className={cn(itemClass, 'text-hj-text')}
                            >
                                Copy link
                            </button>
                            <button type="button" role="menuitem" disabled={busy} onClick={act('close')} className={cn(itemClass, 'text-hj-text')}>
                                Close
                            </button>
                        </>
                    ) : null}
                    {live || job.status === 'closed' ? (
                        <button type="button" role="menuitem" disabled={busy} onClick={act('archive')} className={cn(itemClass, 'text-hj-text')}>
                            Archive
                        </button>
                    ) : null}
                    {canManage ? (
                        <button
                            type="button"
                            role="menuitem"
                            disabled={busy}
                            onClick={act('delete')}
                            className={cn(itemClass, 'text-hj-danger hover:bg-hj-danger-bg')}
                        >
                            Delete
                        </button>
                    ) : null}
                </div>
            )}
        </div>
    );
}
