import { AppShell, StatusPill } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { JobActionsMenu, jobActionCopy, type JobRowAction } from '@/components/job-actions-menu';
import { JobsListSkeleton } from '@/components/skeleton';
import { fieldClass, inlineLinkClass, secondaryButtonClass, submitButtonClass } from '@/components/ui';
import { useSearchParams } from '@/config/useSearchParams';
import { ApiError } from '@/lib/api-client';
import { formatCount, formatDeadline, plural } from '@/lib/format';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { archiveJob, closeJob, deleteJob, listJobs, publishJob } from './api';
import type { JobItem, JobPage } from './types';

const STATUS_FILTERS = [
    { label: 'All', value: '' },
    { label: 'Draft', value: 'draft' },
    { label: 'Published', value: 'published' },
    { label: 'Closed', value: 'closed' },
    { label: 'Archived', value: 'archived' },
] as const;

const JOB_ROW = 'md:grid md:grid-cols-[minmax(0,1fr)_6.5rem_5.5rem_7.5rem_2.75rem] md:gap-x-4';

const PER_PAGE = 10;

const RUN_ACTION: Record<JobRowAction, (id: number) => Promise<unknown>> = {
    publish: publishJob,
    close: closeJob,
    archive: archiveJob,
    delete: deleteJob,
};

export default function JobsPage() {
    const { auth } = usePage<SharedData>().props;
    const hasCompany = Boolean(auth.user?.company_id);

    const [jobs, setJobs] = useState<JobItem[]>([]);
    const searchParams = useSearchParams();
    const initialStatus = searchParams.get('status') ?? '';
    const [status, setStatus] = useState(() => (STATUS_FILTERS.some((filter) => filter.value === initialStatus) ? initialStatus : ''));
    const [search, setSearch] = useState(() => searchParams.get('q')?.trim() ?? '');
    const [searchInput, setSearchInput] = useState(search);
    const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
    const [meta, setMeta] = useState<JobPage['meta']>(null);
    const [loading, setLoading] = useState(hasCompany);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [pending, setPending] = useState<{ job: JobItem; action: JobRowAction } | null>(null);
    const [running, setRunning] = useState(false);
    const [openMenuId, setOpenMenuId] = useState<number | null>(null);

    const loadJobs = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const result = await listJobs({ status: status || undefined, search: search || undefined, per_page: PER_PAGE, page });
            setJobs(result.items);
            setMeta(result.meta);
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load your jobs.');
        } finally {
            setLoading(false);
        }
    }, [status, search, page]);

    useEffect(() => {
        if (hasCompany) void loadJobs();
    }, [hasCompany, loadJobs]);

    useEffect(() => {
        const query = new URLSearchParams();
        if (status) query.set('status', status);
        if (search) query.set('q', search);
        if (page > 1) query.set('page', String(page));
        const url = `${route('jobs.index', undefined, false)}${query.size ? `?${query}` : ''}`;
        if (url !== window.location.pathname + window.location.search) router.replace({ url, preserveState: true, preserveScroll: true });
    }, [status, search, page]);

    useEffect(() => {
        const next = searchInput.trim();
        if (next === search) return;
        const timer = window.setTimeout(() => {
            setPage(1);
            setSearch(next);
        }, 350);
        return () => window.clearTimeout(timer);
    }, [searchInput, search]);

    function onSearch(e: FormEvent) {
        e.preventDefault();
        setPage(1);
        setSearch(searchInput.trim());
    }

    function clearFilters() {
        setPage(1);
        setStatus('');
        setSearch('');
        setSearchInput('');
    }

    async function confirmPending() {
        if (!pending) return;
        setRunning(true);
        try {
            await RUN_ACTION[pending.action](pending.job.id);
            toastSuccess(jobActionCopy(pending.action, pending.job).done);
            if (pending.action === 'delete' && jobs.length === 1 && page > 1) setPage(page - 1);
            else await loadJobs();
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('That didn’t work. Please try again.');
        } finally {
            setRunning(false);
            setPending(null);
        }
    }

    const copy = pending ? jobActionCopy(pending.action, pending.job) : null;
    const lastPage = meta?.last_page ?? 1;
    const total = meta?.total ?? 0;
    const counts = meta?.status_counts ?? {};

    if (!hasCompany) {
        return (
            <AppShell title="Jobs" subtitle="Create, publish, and manage your open roles">
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Jobs are posted on your company&apos;s careers page.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell
            title="Jobs"
            subtitle="Create, publish, and manage your open roles"
            actions={
                <Link href={route('jobs.new')} className={cn(submitButtonClass, 'h-10 w-auto sm:h-10')}>
                    Create job
                </Link>
            }
        >
            <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="-mx-4 flex [scrollbar-width:none] gap-x-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {STATUS_FILTERS.map((filter) => (
                        <button
                            key={filter.value || 'all'}
                            type="button"
                            aria-pressed={status === filter.value}
                            onClick={() => {
                                setPage(1);
                                setStatus(filter.value);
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

                <form onSubmit={onSearch} role="search" className="w-full xl:w-72">
                    <input
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search jobs…"
                        aria-label="Search jobs"
                        className={fieldClass}
                    />
                </form>
            </div>

            {loading && !jobs.length ? (
                <JobsListSkeleton />
            ) : loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0">{loadError}</p>
                    <button type="button" onClick={() => void loadJobs()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Try again
                    </button>
                </div>
            ) : jobs.length === 0 ? (
                <div className="border-hj-border bg-hj-card border px-6 py-12 text-center">
                    {status || search ? (
                        <>
                            <p className="text-hj-text m-0 text-[15px] font-medium">No jobs match these filters</p>
                            <p className="text-hj-muted m-0 mt-1 text-[14px]">{search ? `Nothing found for "${search}".` : 'Try another status.'}</p>
                            <button type="button" onClick={clearFilters} className={cn(inlineLinkClass, 'mt-2 inline-block py-3')}>
                                Clear filters
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="text-hj-text m-0 text-[15px] font-medium">No jobs yet</p>
                            <p className="text-hj-muted m-0 mt-1 text-[14px]">
                                Create your first job, then publish it to start receiving applicants.
                            </p>
                            <Link href={route('jobs.new')} className={cn(submitButtonClass, 'mx-auto mt-4 w-auto sm:h-11')}>
                                Create your first job
                            </Link>
                        </>
                    )}
                </div>
            ) : (
                <div aria-busy={loading} className={cn('border-hj-border bg-hj-card border transition-opacity', loading && 'opacity-60')}>
                    <div
                        className={cn(
                            JOB_ROW,
                            'border-hj-border text-hj-muted hidden border-b px-6 py-3 font-mono text-[11px] tracking-[0.06em] uppercase',
                        )}
                    >
                        <span>Job</span>
                        <span>Status</span>
                        <span>Applicants</span>
                        <span>Deadline</span>
                        <span className="sr-only">Actions</span>
                    </div>
                    <ul className="divide-hj-border-soft m-0 list-none divide-y p-0">
                        {jobs.map((job) => {
                            const applicants = job.applications_count ?? 0;
                            const details = [
                                job.job_type?.name,
                                job.location?.name,
                                job.education_label?.name,
                                job.vacancy ? plural(job.vacancy, 'opening') : null,
                            ]
                                .filter(Boolean)
                                .join(' · ');
                            return (
                                <li
                                    key={job.id}
                                    className={cn(
                                        JOB_ROW,
                                        'hover:bg-hj-border-soft/60 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 transition sm:px-6',
                                        openMenuId === job.id && 'relative z-50',
                                    )}
                                >
                                    <div className="min-w-0 basis-full">
                                        <Link
                                            href={route('jobs.show', job.id)}
                                            className="text-hj-text hover:decoration-hj-brand text-[15px] font-medium underline decoration-transparent underline-offset-4"
                                        >
                                            {job.title}
                                        </Link>
                                        <p className="text-hj-muted m-0 mt-1 text-[13px]">
                                            {details || 'No details yet'}
                                            {job.deadline ? <span className="md:hidden"> · Closes {formatDeadline(job.deadline)}</span> : null}
                                        </p>
                                    </div>
                                    <StatusPill status={job.status} />
                                    <Link
                                        href={route('applications.index', { job: job.id })}
                                        className="text-hj-text hover:decoration-hj-brand inline-flex min-h-11 items-center text-[14px] underline decoration-transparent underline-offset-4 md:min-h-0"
                                    >
                                        {formatCount(applicants)}
                                        <span className="text-hj-muted md:hidden">&nbsp;{applicants === 1 ? 'applicant' : 'applicants'}</span>
                                    </Link>
                                    <span className="text-hj-muted text-[14px] max-md:hidden">{formatDeadline(job.deadline)}</span>
                                    <div className="ml-auto md:ml-0">
                                        <JobActionsMenu
                                            job={job}
                                            busy={running && pending?.job.id === job.id}
                                            onOpenChange={(open) => setOpenMenuId(open ? job.id : null)}
                                            onAction={(action) => setPending({ job, action })}
                                        />
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="border-hj-border flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2 sm:px-6">
                        <p className="text-hj-muted m-0 py-3 text-[14px] tabular-nums">
                            {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, total)} of {plural(total, 'job')}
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
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(copy)}
                title={copy?.title ?? ''}
                description={copy?.description ?? ''}
                confirmLabel={copy?.confirmLabel}
                danger={copy?.danger}
                busy={running}
                onConfirm={() => void confirmPending()}
                onCancel={() => setPending(null)}
            />
        </AppShell>
    );
}
