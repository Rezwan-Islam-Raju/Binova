import { AppShell, AvatarBubble, StatusPill } from '@/components/app-shell';
import {
    BulkEmailDialog,
    CandidateEmailDialog,
    listActiveTemplates,
    prepareCandidateEmail,
    type CandidateEmailDraft,
} from '@/components/candidate-email-dialog';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MatchingScore } from '@/components/matching-score';
import { ApplicationsListSkeleton } from '@/components/skeleton';
import { SubmitButton, fieldClass, inlineLinkClass, secondaryButtonClass, submitButtonClass } from '@/components/ui';
import { useSearchParams } from '@/config/useSearchParams';
import { ApiError } from '@/lib/api-client';
import { formatDateTime, plural, statusLabel } from '@/lib/format';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { listJobs } from '../jobs/api';
import type { JobItem } from '../jobs/types';
import type { MailTemplate } from '../settings/mail-templates/types';
import {
    bulkStatusAction,
    hireApplication,
    listAllApplications,
    listApplications,
    rejectApplication,
    restoreApplication,
    selectApplication,
    shortlistApplication,
} from './api';
import type { ApplicationItem, ApplicationListParams, ApplicationPage, ApplicationStatusAction, ApplicationStatusResult, BulkAction } from './types';

const STATUS_FILTERS = [
    { label: 'All', value: '' },
    { label: 'Received', value: 'received' },
    { label: 'Short List', value: 'shortlisted' },
    { label: 'Interview', value: 'interview' },
    { label: 'Selected', value: 'selected' },
    { label: 'Hired', value: 'hired' },
    { label: 'Rejected', value: 'rejected' },
] as const;

const SORTS = [
    { label: 'Newest first', value: 'newest' },
    { label: 'Best match', value: 'best_match' },
    { label: 'Oldest first', value: 'oldest' },
] as const;

type Sort = (typeof SORTS)[number]['value'];

const scoreParam = (value: string | null) => (value && /^\d{1,3}$/.test(value) ? Number(value) : undefined);

const PER_PAGE = 10;

const VALID_STATUS = new Set<string>(STATUS_FILTERS.map((filter) => filter.value).filter(Boolean));

const RUN_ACTION: Record<ApplicationStatusAction, ((id: number) => Promise<ApplicationStatusResult>) | undefined> = {
    shortlist: shortlistApplication,
    select: selectApplication,
    hire: hireApplication,
    reject: rejectApplication,
    restore: restoreApplication,
};

const DONE: Record<ApplicationStatusAction, string> = {
    shortlist: 'moved to Short List',
    select: 'selected',
    hire: 'marked as hired',
    reject: 'rejected',
    restore: 'restored',
};

const APP_ROW = 'xl:grid xl:grid-cols-[minmax(0,1fr)_9rem_7rem_22rem] xl:gap-x-4';

const CONFIRM_ACTIONS = new Set<ApplicationStatusAction>(['reject', 'hire']);

function csvEscape(value: string | number | null | undefined) {
    const text = value == null ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadApplicantsCsv(rows: ApplicationItem[]) {
    const headers = ['Name', 'Email', 'Phone', 'Job', 'Status', 'Matching score', 'Experience', 'Applied at'];
    const lines = [
        headers.join(','),
        ...rows.map((app) =>
            [
                app.name,
                app.email,
                app.phone,
                app.job?.title,
                statusLabel(app.status),
                app.ats_score != null ? `${app.ats_score}%` : '',
                app.experience_years == null && app.experience_months == null
                    ? ''
                    : `${app.experience_years ?? 0} years ${app.experience_months ?? 0} months`,
                formatDateTime(app.applied_at || app.created_at),
            ]
                .map(csvEscape)
                .join(','),
        ),
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `applicants-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function confirmCopy(app: ApplicationItem, action: ApplicationStatusAction) {
    const job = app.job?.title ?? 'this job';
    return action === 'hire'
        ? {
              title: `Mark ${app.name} as hired?`,
              description: `This marks them as hired for ${job}. You can undo it with Restore.`,
              confirmLabel: 'Mark as hired',
              danger: false,
          }
        : {
              title: `Reject ${app.name}?`,
              description: `They leave your active pipeline for ${job}. You can still find them under Rejected.`,
              confirmLabel: 'Reject',
              danger: true,
          };
}

function bulkCopy(action: BulkAction, count: number, skipped: number) {
    const skip = skipped ? ` ${plural(skipped, 'other')} can’t be ${action === 'reject' ? 'rejected' : 'shortlisted'} and will be skipped.` : '';
    return action === 'reject'
        ? {
              title: `Reject ${plural(count, 'candidate')}?`,
              description: `They leave your active pipeline and each gets your rejection email, if it’s turned on.${skip}`,
              confirmLabel: `Reject ${count}`,
              danger: true,
          }
        : {
              title: `Move ${plural(count, 'candidate')} to Short List?`,
              description: `Each gets your Short List email, if it’s turned on.${skip}`,
              confirmLabel: `Short List ${count}`,
              danger: false,
          };
}

export default function ApplicationsPage() {
    return (
        <Suspense fallback={<ApplicationsListSkeleton />}>
            <ApplicationsContent />
        </Suspense>
    );
}

function ApplicationsContent() {
    const searchParams = useSearchParams();
    const initialStatus = searchParams.get('status') || '';

    const [items, setItems] = useState<ApplicationItem[]>([]);
    const [jobs, setJobs] = useState<JobItem[]>([]);
    const [status, setStatus] = useState(() => (VALID_STATUS.has(initialStatus) ? initialStatus : ''));
    const [jobId, setJobId] = useState(() => searchParams.get('job')?.match(/^\d+$/)?.[0] ?? '');
    const [scoreRange, setScoreRange] = useState(() => ({
        min: scoreParam(searchParams.get('score_min')),
        max: scoreParam(searchParams.get('score_max')),
    }));
    const [sort, setSort] = useState<Sort>(() => (searchParams.get('sort') === 'best_match' ? 'best_match' : 'newest'));
    const [search, setSearch] = useState(() => searchParams.get('q')?.trim() ?? '');
    const [searchInput, setSearchInput] = useState(search);
    const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
    const [meta, setMeta] = useState<ApplicationPage['meta']>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [busy, setBusy] = useState<{ id: number; action: ApplicationStatusAction } | null>(null);
    const [confirmTarget, setConfirmTarget] = useState<{ app: ApplicationItem; action: ApplicationStatusAction } | null>(null);
    const [emailDraft, setEmailDraft] = useState<CandidateEmailDraft | null>(null);
    const [exporting, setExporting] = useState(false);
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [bulkConfirm, setBulkConfirm] = useState<BulkAction | null>(null);
    const [bulkBusy, setBulkBusy] = useState(false);
    const [bulkEmail, setBulkEmail] = useState<MailTemplate[] | null>(null);

    const filters: ApplicationListParams = {
        status: status || undefined,
        search: search || undefined,
        job_id: jobId ? Number(jobId) : undefined,
        score_min: scoreRange.min,
        score_max: scoreRange.max,
        sort,
    };
    const hasScore = scoreRange.min != null || scoreRange.max != null;
    const hasFilters = Boolean(status || search || jobId || hasScore);
    const lastPage = meta?.last_page ?? 1;
    const total = meta?.total ?? 0;
    const counts = meta?.status_counts ?? {};

    const loadApplications = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const result = await listApplications({
                status: status || undefined,
                search: search || undefined,
                job_id: jobId ? Number(jobId) : undefined,
                score_min: scoreRange.min,
                score_max: scoreRange.max,
                sort,
                per_page: PER_PAGE,
                page,
            });
            setItems(result.items);
            setSelected(new Set());
            setMeta(result.meta);
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load applications.');
        } finally {
            setLoading(false);
        }
    }, [status, search, jobId, scoreRange, sort, page]);

    useEffect(() => {
        void loadApplications();
    }, [loadApplications]);

    useEffect(() => {
        const query = new URLSearchParams();
        if (status) query.set('status', status);
        if (jobId) query.set('job', jobId);
        if (search) query.set('q', search);
        if (sort !== 'newest') query.set('sort', sort);
        if (scoreRange.min != null) query.set('score_min', String(scoreRange.min));
        if (scoreRange.max != null) query.set('score_max', String(scoreRange.max));
        if (page > 1) query.set('page', String(page));
        const url = `${route('applications.index', undefined, false)}${query.size ? `?${query}` : ''}`;
        if (url !== window.location.pathname + window.location.search) router.replace({ url, preserveState: true, preserveScroll: true });
    }, [status, jobId, search, sort, scoreRange, page]);

    useEffect(() => {
        const next = searchInput.trim();
        if (next === search) return;
        const timer = window.setTimeout(() => {
            setPage(1);
            setSearch(next);
        }, 350);
        return () => window.clearTimeout(timer);
    }, [searchInput, search]);

    useEffect(() => {
        listJobs({ per_page: 100 })
            .then((result) => setJobs(result.items))
            .catch(() => setJobs([]));
    }, []);

    function onSearch(e: FormEvent) {
        e.preventDefault();
        setPage(1);
        setSearch(searchInput.trim());
    }

    function clearFilters() {
        setPage(1);
        setStatus('');
        setJobId('');
        setScoreRange({ min: undefined, max: undefined });
        setSearch('');
        setSearchInput('');
    }

    async function runStatusAction(app: ApplicationItem, action: ApplicationStatusAction) {
        const run = RUN_ACTION[action];
        if (!run) return;
        setBusy({ id: app.id, action });
        try {
            const updated = await run(app.id);
            const moved = action === 'restore' ? `${app.name} moved back to ${statusLabel(updated.status)}.` : `${app.name} ${DONE[action]}.`;
            toastSuccess(updated.email_sent ? `${moved} We emailed them.` : moved);
            if (!updated.email_sent) void prepareCandidateEmail(app, { action, from: app.status }).then(setEmailDraft);
            await loadApplications();
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not update this candidate.');
        } finally {
            setBusy(null);
            setConfirmTarget(null);
        }
    }

    function onActionClick(app: ApplicationItem, action: ApplicationStatusAction) {
        if (CONFIRM_ACTIONS.has(action)) setConfirmTarget({ app, action });
        else void runStatusAction(app, action);
    }

    async function onExportCsv() {
        setExporting(true);
        try {
            const rows = await listAllApplications(filters);
            if (rows.length === 0) {
                toastError('No applicants to export for these filters.');
                return;
            }
            downloadApplicantsCsv(rows);
            toastSuccess(`Exported ${rows.length} applicant${rows.length === 1 ? '' : 's'}.`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not export applicants.');
        } finally {
            setExporting(false);
        }
    }

    function toggleSelected(id: number) {
        setSelected((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    async function runBulk(action: BulkAction) {
        setBulkBusy(true);
        try {
            const result = await bulkStatusAction(
                action,
                eligible(action).map((app) => app.id),
            );
            const emails = result.emails ? ` ${plural(result.emails, 'email')} on the way.` : ' No emails sent: mail or this template is turned off.';
            toastSuccess(`${plural(result.updated, 'candidate')} ${DONE[action]}.${emails}`);
            await loadApplications();
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not update these candidates.');
        } finally {
            setBulkBusy(false);
            setBulkConfirm(null);
        }
    }

    const picked = items.filter((app) => selected.has(app.id));
    const eligible = (action: BulkAction) => picked.filter((app) => app.available_actions.some((item) => item.action === action));
    const copy = confirmTarget ? confirmCopy(confirmTarget.app, confirmTarget.action) : null;
    const bulk = bulkConfirm ? bulkCopy(bulkConfirm, eligible(bulkConfirm).length, picked.length - eligible(bulkConfirm).length) : null;

    return (
        <AppShell title="Applications" subtitle="Move candidates through your hiring pipeline">
            <div className="mb-4 space-y-3">
                <div className="-mx-4 flex [scrollbar-width:none] gap-x-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {STATUS_FILTERS.map((filter) => (
                        <button
                            key={filter.value || 'all'}
                            type="button"
                            aria-pressed={status === filter.value}
                            onClick={() => {
                                setStatus(filter.value);
                                setPage(1);
                            }}
                            className="text-hj-nav hover:text-hj-text aria-pressed:border-hj-brand aria-pressed:text-hj-text h-11 shrink-0 border-b-2 border-transparent px-2 transition xl:px-3"
                        >
                            {filter.label}
                            {meta ? (
                                <span className="text-hj-muted ml-1 tabular-nums">
                                    {(filter.value ? counts[filter.value] : Object.values(counts).reduce((sum, count) => sum + count, 0)) ?? 0}
                                </span>
                            ) : null}
                        </button>
                    ))}
                </div>

                <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_14rem_11rem]">
                    <form onSubmit={onSearch} role="search" className="md:col-span-2 xl:col-span-1">
                        <input
                            type="search"
                            aria-label="Search candidates"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search by name, email or phone…"
                            className={fieldClass}
                        />
                    </form>
                    <select
                        aria-label="Filter by job"
                        value={jobId}
                        onChange={(e) => {
                            setJobId(e.target.value);
                            setPage(1);
                        }}
                        className={fieldClass}
                    >
                        <option value="">All jobs</option>
                        {jobs.map((job) => (
                            <option key={job.id} value={job.id}>
                                {job.title}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label="Sort candidates"
                        value={sort}
                        onChange={(e) => {
                            setSort(e.target.value as Sort);
                            setPage(1);
                        }}
                        className={fieldClass}
                    >
                        {SORTS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
                {hasScore ? (
                    <p className="text-hj-muted m-0 flex flex-wrap items-center gap-x-3 text-[14px]">
                        <span>
                            Showing AI match {scoreRange.min ?? 0}–{scoreRange.max ?? 100}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setScoreRange({ min: undefined, max: undefined });
                                setPage(1);
                            }}
                            className={cn(inlineLinkClass, 'inline-flex h-11 items-center')}
                        >
                            Show all scores
                        </button>
                    </p>
                ) : null}
            </div>

            {loading && !items.length ? (
                <ApplicationsListSkeleton />
            ) : loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0">{loadError}</p>
                    <button type="button" onClick={() => void loadApplications()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Try again
                    </button>
                </div>
            ) : items.length === 0 ? (
                <div className="border-hj-border bg-hj-card border px-6 py-12 text-center">
                    {hasFilters ? (
                        <>
                            <p className="text-hj-text m-0 text-[15px] font-medium">No candidates match these filters</p>
                            <p className="text-hj-muted m-0 mt-1 text-[14px]">
                                {search ? `Nothing found for "${search}".` : 'Try another stage or job.'}
                            </p>
                            <button type="button" onClick={clearFilters} className={cn(inlineLinkClass, 'mt-2 inline-block py-3')}>
                                Clear filters
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="text-hj-text m-0 text-[15px] font-medium">No applicants yet</p>
                            <p className="text-hj-muted m-0 mt-1 text-[14px]">Publish a job and share it to start receiving applications.</p>
                            <Link href={route('jobs.index')} className={cn(submitButtonClass, 'mx-auto mt-4 w-auto sm:h-11')}>
                                Go to jobs
                            </Link>
                        </>
                    )}
                </div>
            ) : (
                <div aria-busy={loading} className={cn('border-hj-border bg-hj-card border transition-opacity', loading && 'opacity-60')}>
                    <div className="border-hj-border flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-1 sm:px-6">
                        <label className="flex h-11 cursor-pointer items-center gap-3">
                            <input
                                type="checkbox"
                                checked={picked.length === items.length}
                                ref={(el) => {
                                    if (el) el.indeterminate = picked.length > 0 && picked.length < items.length;
                                }}
                                onChange={() => setSelected(picked.length === items.length ? new Set() : new Set(items.map((app) => app.id)))}
                                className="accent-hj-brand size-4"
                            />
                            <span className="text-hj-muted font-sans text-[14px] tracking-normal normal-case">
                                {picked.length ? `${picked.length} selected` : 'Select all on this page'}
                            </span>
                        </label>
                        {picked.length ? (
                            <div className="flex flex-wrap gap-2 sm:ml-auto">
                                {(['shortlist', 'reject'] as const).map((action) =>
                                    eligible(action).length ? (
                                        <button
                                            key={action}
                                            type="button"
                                            disabled={bulkBusy}
                                            onClick={() => setBulkConfirm(action)}
                                            className={cn(
                                                secondaryButtonClass,
                                                action === 'reject' && 'text-hj-danger hover:border-hj-danger-border',
                                            )}
                                        >
                                            {action === 'reject' ? 'Reject' : 'Short List'} {eligible(action).length}
                                        </button>
                                    ) : null,
                                )}
                                <button type="button" onClick={() => void listActiveTemplates().then(setBulkEmail)} className={secondaryButtonClass}>
                                    Email {picked.length}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelected(new Set())}
                                    className={cn(secondaryButtonClass, 'border-transparent')}
                                >
                                    Clear
                                </button>
                            </div>
                        ) : null}
                    </div>
                    <div
                        className={cn(
                            APP_ROW,
                            'border-hj-border text-hj-muted hidden border-b px-6 py-3 font-mono text-[11px] tracking-[0.06em] uppercase',
                        )}
                    >
                        <span>Candidate</span>
                        <span>Match</span>
                        <span>Status</span>
                        <span className="sr-only">Actions</span>
                    </div>
                    <ul className="divide-hj-border-soft m-0 list-none divide-y p-0">
                        {items.map((app) => (
                            <li
                                key={app.id}
                                className={cn(
                                    APP_ROW,
                                    'hover:bg-hj-border-soft/60 flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 transition sm:px-6',
                                )}
                            >
                                <div className="flex min-w-0 basis-full items-start gap-3">
                                    <input
                                        type="checkbox"
                                        checked={selected.has(app.id)}
                                        onChange={() => toggleSelected(app.id)}
                                        aria-label={`Select ${app.name}`}
                                        className="accent-hj-brand mt-2.5 size-4 shrink-0 cursor-pointer"
                                    />
                                    <AvatarBubble name={app.name} className="size-9 text-[12px]" />
                                    <div className="min-w-0">
                                        <Link
                                            href={route('applications.show', app.id)}
                                            className="text-hj-text hover:decoration-hj-brand text-[15px] font-medium underline decoration-transparent underline-offset-4"
                                        >
                                            {app.name}
                                        </Link>
                                        <p className="text-hj-muted m-0 text-[13px]">
                                            {app.job?.title || 'Unknown job'} · {formatDateTime(app.applied_at || app.created_at)}
                                            {app.other_applications_count ? (
                                                <span className="text-hj-text">
                                                    {' '}
                                                    · Applied to {plural(app.other_applications_count, 'other job')}
                                                </span>
                                            ) : null}
                                        </p>
                                        <p className="text-hj-muted m-0 text-[13px] [overflow-wrap:anywhere]">
                                            {[app.email, app.phone?.replace(/ /g, '\u00a0')].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                </div>
                                <MatchingScore className="w-36" score={app.ats_score} years={app.experience_years} months={app.experience_months} />
                                <StatusPill status={app.status} />
                                <div className="flex w-full flex-wrap gap-2 md:ml-auto md:w-auto xl:flex-nowrap xl:justify-end">
                                    {app.can_schedule_interview ? (
                                        <Link
                                            href={route('applications.show', { id: app.id, schedule: 1 })}
                                            className={cn(secondaryButtonClass, 'shrink-0 grow whitespace-nowrap max-md:px-3 md:grow-0')}
                                        >
                                            Schedule
                                        </Link>
                                    ) : null}
                                    {app.available_actions.map(({ action, label }) => (
                                        <SubmitButton
                                            key={action}
                                            type="button"
                                            processing={busy?.id === app.id && busy.action === action && !confirmTarget}
                                            processingLabel={label}
                                            disabled={busy?.id === app.id}
                                            onClick={() => onActionClick(app, action)}
                                            className={cn(
                                                secondaryButtonClass,
                                                'shrink-0 grow whitespace-nowrap max-md:px-3 md:grow-0',
                                                action === 'reject' && 'text-hj-danger hover:border-hj-danger-border border-transparent',
                                            )}
                                        >
                                            {label}
                                        </SubmitButton>
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ul>

                    <div className="border-hj-border flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2 sm:px-6">
                        <p className="text-hj-muted m-0 text-[14px] tabular-nums">
                            {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, total)} of {plural(total, 'candidate')}
                        </p>
                        {lastPage > 1 ? (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className={cn(secondaryButtonClass, 'border-transparent')}
                                >
                                    ← Prev
                                </button>
                                <span className="text-hj-muted font-mono text-[12px] tracking-[0.06em] uppercase">
                                    Page {page} of {lastPage}
                                </span>
                                <button
                                    type="button"
                                    disabled={page >= lastPage}
                                    onClick={() => setPage((p) => p + 1)}
                                    className={cn(secondaryButtonClass, 'border-transparent')}
                                >
                                    Next →
                                </button>
                            </div>
                        ) : null}
                        <SubmitButton
                            type="button"
                            processing={exporting}
                            processingLabel="Exporting…"
                            onClick={() => void onExportCsv()}
                            className={secondaryButtonClass}
                        >
                            Export CSV
                        </SubmitButton>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(copy)}
                title={copy?.title ?? ''}
                description={copy?.description ?? ''}
                confirmLabel={copy?.confirmLabel}
                danger={copy?.danger}
                busy={busy != null}
                onConfirm={() => confirmTarget && void runStatusAction(confirmTarget.app, confirmTarget.action)}
                onCancel={() => setConfirmTarget(null)}
            />

            <ConfirmDialog
                open={Boolean(bulk)}
                title={bulk?.title ?? ''}
                description={bulk?.description ?? ''}
                confirmLabel={bulk?.confirmLabel}
                danger={bulk?.danger}
                busy={bulkBusy}
                onConfirm={() => bulkConfirm && void runBulk(bulkConfirm)}
                onCancel={() => setBulkConfirm(null)}
            />

            {emailDraft && <CandidateEmailDialog draft={emailDraft} onClose={() => setEmailDraft(null)} />}
            {bulkEmail && (
                <BulkEmailDialog
                    applications={picked}
                    templates={bulkEmail}
                    onClose={() => setBulkEmail(null)}
                    onSent={() => setSelected(new Set())}
                />
            )}
        </AppShell>
    );
}
