import { AppShell, StatusPill } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { InterviewCalendar, dateKeyOf, interviewState, interviewTime, stateChipClass, type InterviewState } from '@/components/interview-calendar';
import { InterviewFormDialog, InterviewResultDialog } from '@/components/interview-dialogs';
import { Skeleton, inlineLinkClass, secondaryButtonClass } from '@/components/ui';
import { useCompanyClock } from '@/config/useCompanyClock';
import { useSearchParams } from '@/config/useSearchParams';
import { ApiError } from '@/lib/api-client';
import { interviewDateKey, interviewTypeLabel, plural } from '@/lib/format';
import { toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cancelInterview, getInterviewBoard, rescheduleInterview, submitInterviewResult } from './api';
import type { CalendarInterview } from './types';

type Action = { kind: 'feedback' | 'reschedule' | 'cancel'; row: CalendarInterview } | null;

const cardClass = 'border border-hj-border bg-hj-card';
const linkClass = cn(inlineLinkClass, 'inline-flex h-11 items-center');
const labelClass = 'text-hj-muted m-0 font-mono text-[11px] tracking-[0.06em] uppercase';
const tileClass = cn(cardClass, 'flex flex-col justify-between px-3 py-3 sm:px-5 sm:py-4');
const numberClass = 'font-display text-hj-text m-0 mt-1 text-[24px] font-semibold tracking-[-0.03em] sm:text-[30px]';
const LEGEND: [InterviewState, string][] = [
    ['upcoming', 'Upcoming'],
    ['awaiting', 'Awaiting feedback'],
    ['completed', 'Completed'],
    ['cancelled', 'Cancelled'],
];

function validDate(value: string | null) {
    return value && dateKeyOf(new Date(`${value}T00:00:00`)) === value ? value : null;
}

function shortDay(key: string) {
    return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function whenLabel(row: CalendarInterview) {
    return `${shortDay(interviewDateKey(row.scheduled_at))}, ${interviewTime(row.scheduled_at)}`;
}

function monthRange(monthKey: string) {
    const start = new Date(`${monthKey}T00:00:00`);
    return [monthKey, dateKeyOf(new Date(start.getFullYear(), start.getMonth() + 1, 0))] as const;
}

function dayLabel(key: string) {
    return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function AgendaRow({
    row,
    withDate,
    now,
    onAction,
}: {
    row: CalendarInterview;
    withDate?: boolean;
    now: string;
    onAction: (kind: 'feedback' | 'reschedule' | 'cancel') => void;
}) {
    const state = interviewState(row, now);
    const open = state === 'upcoming' || state === 'awaiting';
    const where = row.type === 'offline' && row.location ? ` · ${row.location}` : '';

    return (
        <li className="border-hj-border-soft grid gap-x-3 border-t px-4 py-3 first:border-t-0 sm:px-5 @lg:grid-cols-[5rem_minmax(0,1fr)]">
            <span className={cn('text-hj-text pt-2.5 font-mono text-[12px]', state === 'cancelled' && 'text-hj-muted line-through')}>
                {withDate && (
                    <span className="text-hj-muted">
                        {new Date(`${interviewDateKey(row.scheduled_at)}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                        ,{' '}
                    </span>
                )}
                {interviewTime(row.scheduled_at)}
            </span>
            <div className="min-w-0">
                <Link
                    href={route('applications.show', row.application_id)}
                    className="text-hj-text inline-block py-2 text-[15px] font-medium hover:underline"
                >
                    {row.candidate}
                </Link>
                <p className="text-hj-muted m-0 text-[13px]">
                    {row.job_title} · {interviewTypeLabel(row.type)}
                    {where}
                </p>
                <p className="text-hj-muted m-0 text-[13px]">
                    With {row.interviewers.map((person) => person.name).join(', ') || 'no interviewers yet'}
                </p>
                {row.notes && <p className="text-hj-muted-2 m-0 mt-1 text-[13px]">Note: {row.notes}</p>}
                {!withDate && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        {state === 'awaiting' ? (
                            <span className="border-hj-danger-border bg-hj-danger-bg text-hj-danger border px-2 py-0.5 font-mono text-[11px] tracking-[0.06em] uppercase">
                                Awaiting feedback
                            </span>
                        ) : (
                            <StatusPill status={row.status} />
                        )}
                        {row.recommendation && <span className="text-hj-text text-[13px]">{row.recommendation}</span>}
                    </div>
                )}
                <div className="flex flex-wrap gap-x-4">
                    {state === 'awaiting' && (
                        <button type="button" onClick={() => onAction('feedback')} className={linkClass}>
                            Add feedback
                        </button>
                    )}
                    {state === 'upcoming' && row.meeting_link && (
                        <a href={row.meeting_link} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            Join ↗
                        </a>
                    )}
                    {open ? (
                        <>
                            <button type="button" onClick={() => onAction('reschedule')} className={linkClass}>
                                Reschedule
                            </button>
                            <button
                                type="button"
                                onClick={() => onAction('cancel')}
                                className={cn(linkClass, 'text-hj-danger decoration-hj-danger-soft')}
                            >
                                Cancel
                            </button>
                        </>
                    ) : (
                        <Link href={route('applications.show', row.application_id)} className={linkClass}>
                            Open
                        </Link>
                    )}
                </div>
            </div>
        </li>
    );
}

function AgendaHeader({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
    return (
        <div className="border-hj-border flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
            <div>
                <h2 className="font-display text-hj-text m-0 text-[20px] font-semibold tracking-[-0.03em]">{title}</h2>
                <p className="text-hj-muted m-0 mt-0.5 text-[13px]">{sub}</p>
            </div>
            {children}
        </div>
    );
}

export default function InterviewsPage() {
    const params = useSearchParams();
    const { now, today, timezone } = useCompanyClock();
    const [selected, setSelected] = useState(() => validDate(params.get('date')) ?? today);
    const [view, setView] = useState<'day' | 'feedback'>(() => (params.get('view') === 'feedback' ? 'feedback' : 'day'));
    const [monthKey, setMonthKey] = useState(() => `${selected.slice(0, 7)}-01`);
    const [interviews, setInterviews] = useState<CalendarInterview[]>([]);
    const [queue, setQueue] = useState<CalendarInterview[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [action, setAction] = useState<Action>(null);
    const [cancelling, setCancelling] = useState(false);
    const agendaRef = useRef<HTMLElement>(null);
    const month = new Date(`${monthKey}T00:00:00`);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        getInterviewBoard(...monthRange(monthKey))
            .then(({ interviews: rows, awaiting }) => {
                if (cancelled) return;
                setInterviews(rows);
                setQueue(awaiting);
            })
            .catch((err) => {
                if (cancelled) return;
                setInterviews([]);
                setQueue([]);
                setError(err instanceof ApiError ? err.message : 'Could not load interviews.');
            })
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [monthKey, reloadKey]);

    function revealAgenda() {
        const agenda = agendaRef.current;
        if (agenda && agenda.getBoundingClientRect().top > window.innerHeight * 0.6)
            requestAnimationFrame(() => agenda.scrollIntoView({ behavior: 'smooth' }));
    }

    function showDay(key: string) {
        setSelected(key);
        setView('day');
        window.history.replaceState(window.history.state, '', route('interviews.index', { date: key }));
    }

    function pickDay(key: string) {
        showDay(key);
        revealAgenda();
    }

    function openQueue() {
        setView('feedback');
        window.history.replaceState(window.history.state, '', route('interviews.index', { view: 'feedback' }));
        revealAgenda();
    }

    function changeMonth(next: Date) {
        const key = dateKeyOf(next);
        setMonthKey(key);
        showDay(today.startsWith(key.slice(0, 7)) ? today : key);
    }

    async function finish(message: string) {
        setAction(null);
        toastSuccess(message);
        await getInterviewBoard(...monthRange(monthKey))
            .then(({ interviews: rows, awaiting }) => {
                setInterviews(rows);
                setQueue(awaiting);
            })
            .catch(() => setError('Saved, but the calendar could not refresh.'));
    }

    async function confirmCancel(row: CalendarInterview) {
        setCancelling(true);
        try {
            await cancelInterview(row.id);
            await finish('Interview cancelled.');
        } catch {
            setAction(null);
        } finally {
            setCancelling(false);
        }
    }

    const dayRows = interviews.filter((row) => interviewDateKey(row.scheduled_at) === selected);
    const next = interviews.map((row) => interviewDateKey(row.scheduled_at)).find((key) => key > selected);
    const states = interviews.map((row) => interviewState(row, now));
    const blank = loading || Boolean(error);
    const onAction = (row: CalendarInterview) => (kind: 'feedback' | 'reschedule' | 'cancel') => setAction({ kind, row });

    return (
        <AppShell title="Interviews" subtitle={`Pick a day to see who you're meeting · Times in ${timezone}`}>
            <div className="grid gap-4 sm:gap-6">
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    <div className={tileClass}>
                        <p className={labelClass}>{month.toLocaleDateString(undefined, { month: 'long' })}</p>
                        <p className={numberClass}>{blank ? '—' : interviews.length}</p>
                    </div>
                    <div className={tileClass}>
                        <p className={labelClass}>Still to come</p>
                        <p className={numberClass}>{blank ? '—' : states.filter((state) => state === 'upcoming').length}</p>
                    </div>
                    <button
                        type="button"
                        onClick={openQueue}
                        aria-pressed={view === 'feedback'}
                        className={cn(tileClass, 'hover:border-hj-text/40 aria-pressed:border-hj-danger text-left transition')}
                    >
                        <span className={labelClass}>Awaiting feedback</span>
                        <span className="flex w-full items-baseline justify-between gap-2">
                            <span className={cn(numberClass, queue.length > 0 && 'text-hj-danger')}>{blank ? '—' : queue.length}</span>
                            <span aria-hidden className="text-hj-muted text-[20px]">
                                →
                            </span>
                        </span>
                    </button>
                </div>

                {error && (
                    <div className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-[14px]">
                        {error}
                        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={secondaryButtonClass}>
                            Try again
                        </button>
                    </div>
                )}

                <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start 2xl:grid-cols-[minmax(0,1fr)_28rem]">
                    <section className={cardClass} aria-busy={loading}>
                        <InterviewCalendar
                            interviews={interviews}
                            month={month}
                            selected={view === 'day' ? selected : undefined}
                            onSelect={pickDay}
                            onMonthChange={changeMonth}
                        />
                        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 px-4 pb-4 sm:px-5">
                            {LEGEND.map(([state, label]) => (
                                <li key={state} className="text-hj-muted flex items-center gap-2 text-[13px]">
                                    <span className={cn('h-3 border-l-4', stateChipClass[state])} />
                                    {label}
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section ref={agendaRef} className={cn(cardClass, '@container scroll-mt-20')} aria-live="polite">
                        {view === 'feedback' ? (
                            <AgendaHeader
                                title="Awaiting feedback"
                                sub={blank ? 'Loading…' : `${plural(queue.length, 'past interview')} without feedback, oldest first`}
                            >
                                <button type="button" onClick={() => showDay(selected)} className={cn(secondaryButtonClass, 'h-10 px-3')}>
                                    Back to {shortDay(selected)}
                                </button>
                            </AgendaHeader>
                        ) : (
                            <AgendaHeader
                                title={dayLabel(selected)}
                                sub={`${loading ? 'Loading…' : error ? 'Not loaded' : dayRows.length ? plural(dayRows.length, 'interview') : 'No interviews'}${selected === today ? ' · Today' : ''}`}
                            />
                        )}

                        {loading ? (
                            <div className="grid gap-3 p-4 sm:p-5">
                                <Skeleton className="h-16 w-full" />
                                <Skeleton className="h-16 w-full" />
                            </div>
                        ) : error ? null : view === 'feedback' ? (
                            queue.length ? (
                                <ul className="m-0 list-none p-0">
                                    {queue.map((row) => (
                                        <AgendaRow key={row.id} row={row} withDate now={now} onAction={onAction(row)} />
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-hj-muted m-0 px-4 py-8 text-[15px] sm:px-5">All caught up. Every past interview has feedback.</p>
                            )
                        ) : dayRows.length ? (
                            <ul className="m-0 list-none p-0">
                                {dayRows.map((row) => (
                                    <AgendaRow key={row.id} row={row} now={now} onAction={onAction(row)} />
                                ))}
                            </ul>
                        ) : (
                            <div className="grid justify-items-start gap-3 px-4 py-6 sm:px-5">
                                <p className="text-hj-muted m-0 text-[15px]">
                                    Nothing booked for this day.
                                    {selected >= today && ' To book one, open a candidate and choose Schedule interview.'}
                                </p>
                                {next ? (
                                    <button type="button" onClick={() => showDay(next)} className={secondaryButtonClass}>
                                        Next interview · {shortDay(next)}
                                    </button>
                                ) : (
                                    <Link href={route('applications.index')} className={inlineLinkClass}>
                                        Go to applicants
                                    </Link>
                                )}
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {action?.kind === 'feedback' && (
                <InterviewResultDialog
                    candidate={action.row.candidate}
                    when={whenLabel(action.row)}
                    onClose={() => setAction(null)}
                    onSubmit={async (payload) => {
                        await submitInterviewResult(action.row.id, payload);
                        await finish('Feedback saved.');
                    }}
                />
            )}

            {action?.kind === 'reschedule' && (
                <InterviewFormDialog
                    mode="reschedule"
                    candidate={action.row.candidate}
                    initial={{ ...action.row, interviewer_ids: action.row.interviewers.map((person) => person.id) }}
                    onClose={() => setAction(null)}
                    onSubmit={async (payload) => {
                        await rescheduleInterview(action.row.id, payload);
                        await finish('Interview rescheduled.');
                    }}
                />
            )}

            <ConfirmDialog
                open={action?.kind === 'cancel'}
                title="Cancel this interview?"
                description={
                    action
                        ? `${action.row.candidate} is emailed that the interview on ${whenLabel(action.row)} is cancelled. This can't be undone.`
                        : ''
                }
                confirmLabel="Cancel interview"
                cancelLabel="Keep it"
                danger
                busy={cancelling}
                onConfirm={() => action && void confirmCancel(action.row)}
                onCancel={() => setAction(null)}
            />
        </AppShell>
    );
}
