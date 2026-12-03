import { StatusPill } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { InterviewFormDialog, InterviewResultDialog } from '@/components/interview-dialogs';
import { InterviewsListSkeleton } from '@/components/skeleton';
import { ApiError } from '@/lib/api-client';
import { formatDateTime, statusLabel } from '@/lib/format';
import { toastSuccess } from '@/lib/toast';
import { cancelInterview, listInterviews, rescheduleInterview, scheduleInterview, submitInterviewResult } from '@/pages/interviews/api';
import type { Interview } from '@/pages/interviews/types';
import { useCallback, useEffect, useState } from 'react';

type Dialog = { kind: 'schedule' } | { kind: 'reschedule' | 'result' | 'cancel'; interview: Interview } | null;

type InterviewsPanelProps = {
    applicationId: number;
    candidate: string;
    canSchedule: boolean;
    onApplicationChanged?: () => void;
    autoOpenSchedule?: boolean;
};

const smallButtonClass =
    'h-8 rounded-none border border-hj-text/20 px-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-hj-text transition hover:border-hj-text/40 disabled:opacity-60';

export function InterviewsPanel({ applicationId, candidate, canSchedule, onApplicationChanged, autoOpenSchedule = false }: InterviewsPanelProps) {
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [dialog, setDialog] = useState<Dialog>(autoOpenSchedule && canSchedule ? { kind: 'schedule' } : null);
    const [cancelling, setCancelling] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setInterviews(await listInterviews(applicationId));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not load interviews.');
        } finally {
            setLoading(false);
        }
    }, [applicationId]);

    useEffect(() => {
        void load();
    }, [load]);

    async function done(message: string) {
        setDialog(null);
        toastSuccess(message);
        await load();
    }

    async function confirmCancel(interview: Interview) {
        setCancelling(true);
        try {
            await cancelInterview(interview.id);
            await done('Interview cancelled.');
        } catch {
            setDialog(null);
        } finally {
            setCancelling(false);
        }
    }

    return (
        <section className="border-hj-border bg-hj-card rounded-none border p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="font-display text-hj-text text-lg font-semibold tracking-tight">Interviews</h2>
                    <p className="text-hj-muted mt-1 font-mono text-[11px] tracking-[0.06em] uppercase">Schedule and track candidate interviews</p>
                </div>
                {canSchedule && (
                    <button
                        type="button"
                        onClick={() => setDialog({ kind: 'schedule' })}
                        className="bg-hj-brand text-hj-paper-ink hover:bg-hj-brand-hover h-10 rounded-none px-4 font-mono text-[12px] tracking-[0.06em] uppercase transition"
                    >
                        Schedule interview
                    </button>
                )}
            </div>

            {!canSchedule && (
                <p className="text-hj-muted-2 mt-3 text-[13px]">
                    Interviews can be scheduled when the candidate is in <span className="text-hj-text">received</span> or{' '}
                    <span className="text-hj-text">interview</span>.
                </p>
            )}

            {error && (
                <div className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft mt-4 rounded-none border px-4 py-3 text-[13px]">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="mt-5">
                    <InterviewsListSkeleton />
                </div>
            ) : interviews.length === 0 ? (
                <p className="text-hj-muted-2 mt-4 text-[13px]">No interviews scheduled yet.</p>
            ) : (
                <ul className="mt-5 space-y-3">
                    {interviews.map((interview) => (
                        <li key={interview.id} className="border-hj-border bg-hj-elevated rounded-none border px-4 py-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="mb-2 flex flex-wrap items-center gap-2">
                                        <StatusPill status={interview.status} />
                                        <span className="text-hj-muted font-mono text-[11px] tracking-[0.06em] uppercase">
                                            {statusLabel(String(interview.type))}
                                        </span>
                                    </div>
                                    <p className="text-hj-text font-mono text-[13px]">{formatDateTime(interview.scheduled_at)}</p>
                                    <p className="text-hj-muted mt-1 text-[13px]">
                                        Interviewers: {interview.interviewers?.map((person) => person.name).join(', ') || 'Unassigned'}
                                    </p>
                                    {interview.type === 'online' && interview.meeting_link && (
                                        <a
                                            href={interview.meeting_link}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-hj-text decoration-hj-brand mt-1 inline-block font-mono text-[12px] tracking-[0.06em] uppercase underline decoration-2 underline-offset-4"
                                        >
                                            Join meeting
                                        </a>
                                    )}
                                    {interview.type === 'offline' && interview.location && (
                                        <p className="text-hj-muted mt-1 text-[13px]">{interview.location}</p>
                                    )}
                                    {interview.notes && <p className="text-hj-muted-2 mt-2 text-[13px]">{interview.notes}</p>}
                                    {interview.scheduler?.name && (
                                        <p className="text-hj-muted-3 mt-2 text-[12px]">Scheduled by {interview.scheduler.name}</p>
                                    )}
                                </div>

                                {['scheduled', 'rescheduled'].includes(interview.status) && (
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setDialog({ kind: 'reschedule', interview })}
                                            className={smallButtonClass}
                                        >
                                            Reschedule
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDialog({ kind: 'result', interview })}
                                            className="bg-hj-brand text-hj-paper-ink hover:bg-hj-brand-hover h-8 rounded-none px-2.5 font-mono text-[11px] tracking-[0.06em] uppercase transition"
                                        >
                                            Submit result
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDialog({ kind: 'cancel', interview })}
                                            className="text-hj-danger hover:bg-hj-danger-bg h-8 rounded-none px-2.5 font-mono text-[11px] tracking-[0.06em] uppercase transition"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </div>

                            {(interview.results || []).length > 0 && (
                                <div className="border-hj-border-soft mt-3 border-t pt-3">
                                    {(interview.results || []).map((result) => (
                                        <div key={result.id} className="text-[13px]">
                                            <p className="text-hj-text">
                                                Rating: {result.rating ?? '—'}/5
                                                {result.recommendation ? ` · ${result.recommendation}` : ''}
                                            </p>
                                            {result.feedback && <p className="text-hj-muted mt-1">{result.feedback}</p>}
                                            <p className="text-hj-muted-3 mt-1 text-[12px]">
                                                {result.interviewer?.name || 'Interviewer'}
                                                {' · '}
                                                {formatDateTime(result.created_at)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {dialog?.kind === 'schedule' && (
                <InterviewFormDialog
                    mode="schedule"
                    candidate={candidate}
                    onClose={() => setDialog(null)}
                    onSubmit={async (payload) => {
                        await scheduleInterview(applicationId, payload);
                        onApplicationChanged?.();
                        await done('Interview scheduled.');
                    }}
                />
            )}

            {dialog?.kind === 'reschedule' && (
                <InterviewFormDialog
                    mode="reschedule"
                    candidate={candidate}
                    initial={{ ...dialog.interview, interviewer_ids: (dialog.interview.interviewers || []).map((person) => person.id) }}
                    onClose={() => setDialog(null)}
                    onSubmit={async (payload) => {
                        await rescheduleInterview(dialog.interview.id, payload);
                        await done('Interview rescheduled.');
                    }}
                />
            )}

            {dialog?.kind === 'result' && (
                <InterviewResultDialog
                    candidate={candidate}
                    when={formatDateTime(dialog.interview.scheduled_at)}
                    onClose={() => setDialog(null)}
                    onSubmit={async (payload) => {
                        await submitInterviewResult(dialog.interview.id, payload);
                        await done('Feedback saved.');
                    }}
                />
            )}

            <ConfirmDialog
                open={dialog?.kind === 'cancel'}
                title="Cancel this interview?"
                description={`${candidate} is emailed that the interview on ${dialog?.kind === 'cancel' ? formatDateTime(dialog.interview.scheduled_at) : ''} is cancelled. This can't be undone.`}
                confirmLabel="Cancel interview"
                cancelLabel="Keep it"
                danger
                busy={cancelling}
                onConfirm={() => dialog?.kind === 'cancel' && void confirmCancel(dialog.interview)}
                onCancel={() => setDialog(null)}
            />
        </section>
    );
}
