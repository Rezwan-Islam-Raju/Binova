import { AppShell, StatusPill } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { jobActionCopy, publicJobUrl } from '@/components/job-actions-menu';
import { RichTextContent } from '@/components/rich-text-content';
import { JobDetailSkeleton } from '@/components/skeleton';
import { inlineLinkClass, secondaryButtonClass, submitButtonClass } from '@/components/ui';
import { useParams } from '@/config/useParams';
import { useRole } from '@/config/useRole';
import { ApiError } from '@/lib/api-client';
import { copyLink } from '@/lib/clipboard';
import { formatCount, formatDeadline, statusLabel } from '@/lib/format';
import { isEmptyRichText } from '@/lib/rich-text';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { closeJob, deleteJob, getJob, publishJob } from '../api';
import type { JobItem } from '../types';

const cardClass = 'border-hj-border bg-hj-card border p-5 sm:p-6';
const headerButton = 'h-10 w-auto px-4 sm:h-10';

export default function JobDetailPage() {
    const { canManage } = useRole();
    const params = useParams<{ id: string }>();
    const jobId = Number(params.id);
    const [job, setJob] = useState<JobItem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const load = useCallback(async () => {
        if (!Number.isFinite(jobId)) {
            setError('Invalid job id.');
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            setJob(await getJob(jobId));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not load this job.');
        } finally {
            setLoading(false);
        }
    }, [jobId]);

    useEffect(() => {
        void load();
    }, [load]);

    async function runAction(action: 'publish' | 'close' | 'delete') {
        if (!job) return;
        const done = jobActionCopy(action, job).done;
        setBusy(true);
        try {
            if (action === 'delete') {
                await deleteJob(job.id);
                toastSuccess(done);
                router.visit(route('jobs.index'), { replace: true });
                return;
            }
            setJob(action === 'publish' ? await publishJob(job.id) : await closeJob(job.id));
            toastSuccess(done);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('That didn’t work. Please try again.');
        } finally {
            setBusy(false);
            setConfirmDelete(false);
        }
    }

    const live = job?.status === 'published';
    const blocks = job
        ? [
              { title: 'Description', body: job.description },
              { title: 'Requirements', body: job.requirements },
              { title: 'Responsibilities', body: job.responsibilities },
              { title: 'Benefits', body: job.benefits },
          ].filter((block) => block.title === 'Description' || (block.body && !isEmptyRichText(block.body)))
        : [];

    return (
        <AppShell
            title={job?.title || 'Job details'}
            subtitle="Review the role before publishing or editing"
            actions={
                job ? (
                    <>
                        {job.status === 'draft' || job.status === 'closed' ? (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void runAction('publish')}
                                className={cn(submitButtonClass, headerButton)}
                            >
                                {job.status === 'closed' ? 'Reopen' : 'Publish'}
                            </button>
                        ) : null}
                        {live ? (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void runAction('close')}
                                className={cn(secondaryButtonClass, headerButton)}
                            >
                                Close job
                            </button>
                        ) : null}
                        <Link href={route('jobs.edit', job.id)} className={cn(secondaryButtonClass, headerButton)}>
                            Edit
                        </Link>
                    </>
                ) : null
            }
        >
            {loading && <JobDetailSkeleton />}

            {error && (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft mb-4 border px-4 py-3 text-[14px]">
                    {error}
                </div>
            )}

            {!loading && job && (
                <div className="space-y-4">
                    <section className={cardClass}>
                        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                            <div className="min-w-0">
                                <StatusPill status={job.status} />
                                <h2 className="font-display text-hj-text mt-3 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">
                                    {job.title}
                                </h2>
                                <p className="text-hj-muted m-0 mt-2 font-mono text-[11px] tracking-[0.06em] uppercase">
                                    {[
                                        job.job_type?.name,
                                        job.location?.name,
                                        job.education_label?.name,
                                        job.years_of_experience != null ? `${job.years_of_experience}+ years exp.` : null,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ') || 'No details yet'}
                                </p>
                            </div>
                            <dl className="m-0 grid grid-cols-3 gap-x-6 gap-y-1 font-mono text-[12px] sm:text-right">
                                <dt className="text-hj-muted">Applicants</dt>
                                <dt className="text-hj-muted">Deadline</dt>
                                <dt className="text-hj-muted">Openings</dt>
                                <dd className="m-0">
                                    <Link href={route('applications.index', { job: job.id })} className={cn(inlineLinkClass, 'text-[14px]')}>
                                        {formatCount(job.applications_count ?? 0)}
                                    </Link>
                                </dd>
                                <dd className="text-hj-text m-0 py-2 text-[14px]">{formatDeadline(job.deadline)}</dd>
                                <dd className="text-hj-text m-0 py-2 text-[14px]">{formatCount(job.vacancy ?? 0)}</dd>
                            </dl>
                        </div>

                        {job.salary_min != null || job.salary_max != null ? (
                            <p className="text-hj-text m-0 mt-4 text-[14px]">
                                {job.salary_currency || 'BDT'} {job.salary_min != null ? formatCount(job.salary_min) : '—'} –{' '}
                                {job.salary_max != null ? formatCount(job.salary_max) : '—'}
                                {job.salary_period?.name ? <span className="text-hj-muted"> / {job.salary_period.name.toLowerCase()}</span> : null}
                                {job.is_salary_negotiable ? <span className="text-hj-muted"> · Negotiable</span> : null}
                                {!job.is_salary_visible ? <span className="text-hj-muted ml-2 text-[13px]">(hidden on the public page)</span> : null}
                            </p>
                        ) : null}

                        {live ? (
                            <div className="border-hj-border-soft mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4">
                                <a href={publicJobUrl(job)} target="_blank" rel="noreferrer" className={inlineLinkClass}>
                                    View public page ↗
                                </a>
                                <button
                                    type="button"
                                    onClick={() => void copyLink(publicJobUrl(job), 'Job link copied.')}
                                    className={cn(secondaryButtonClass, 'h-10')}
                                >
                                    Copy link
                                </button>
                            </div>
                        ) : null}
                    </section>

                    {blocks.map((block) => (
                        <section key={block.title} className={cardClass}>
                            <h3 className="font-display text-hj-text m-0 text-lg font-semibold tracking-tight">{block.title}</h3>
                            <RichTextContent html={block.body} className="text-hj-text-soft mt-3 text-[14px] leading-relaxed" />
                        </section>
                    ))}

                    <section className={cardClass}>
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <h3 className="font-display text-hj-text m-0 text-lg font-semibold tracking-tight">Screening questions</h3>
                            <Link href={route('jobs.edit', job.id)} className={inlineLinkClass}>
                                Manage
                            </Link>
                        </div>
                        {(job.questions || []).length === 0 ? (
                            <p className="text-hj-muted m-0 text-[14px]">No screening questions on this job.</p>
                        ) : (
                            <ul className="m-0 list-none space-y-3 p-0">
                                {(job.questions || []).map((question, index) => (
                                    <li key={question.id} className="border-hj-border bg-hj-elevated border px-4 py-3">
                                        <p className="text-hj-text m-0 text-[14px] font-medium">
                                            {index + 1}. {question.question}
                                            {question.is_required ? <span className="text-hj-danger ml-2 text-[12px]">Required</span> : null}
                                        </p>
                                        <p className="text-hj-muted m-0 mt-1 font-mono text-[11px] tracking-[0.04em] uppercase">
                                            Type: {statusLabel(String(question.type))}
                                            {question.options?.length ? ` · Options: ${question.options.join(', ')}` : ''}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link href={route('jobs.index')} className={inlineLinkClass}>
                            ← Back to jobs
                        </Link>
                        {canManage ? (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDelete(true)}
                                className={cn(secondaryButtonClass, 'text-hj-danger hover:bg-hj-danger-bg border-transparent')}
                            >
                                Delete job
                            </button>
                        ) : null}
                    </div>
                </div>
            )}

            {job ? (
                <ConfirmDialog
                    open={confirmDelete}
                    {...jobActionCopy('delete', job)}
                    busy={busy}
                    onConfirm={() => void runAction('delete')}
                    onCancel={() => setConfirmDelete(false)}
                />
            ) : null}
        </AppShell>
    );
}
