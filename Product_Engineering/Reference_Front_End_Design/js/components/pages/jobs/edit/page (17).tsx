import { AppShell } from '@/components/app-shell';
import { JobForm } from '@/components/job-form';
import { JobFormSkeleton } from '@/components/skeleton';
import { secondaryButtonClass } from '@/components/ui';
import { useParams } from '@/config/useParams';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { getJob } from '../api';
import type { JobItem } from '../types';

export default function EditJobPage() {
    const params = useParams<{ id: string }>();
    const jobId = Number(params.id);
    const [job, setJob] = useState<JobItem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        if (!Number.isFinite(jobId)) {
            setError('Invalid job id.');
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        getJob(jobId)
            .then((data) => {
                if (!cancelled) setJob(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load this job.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [jobId]);

    return (
        <AppShell
            title="Edit job"
            subtitle={job?.title || 'Update role details and screening questions'}
            actions={
                job ? (
                    <Link href={route('jobs.show', job.id)} className={cn(secondaryButtonClass, 'h-10 px-4')}>
                        View job
                    </Link>
                ) : null
            }
        >
            {loading && <JobFormSkeleton />}

            {error && (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-3 text-[14px]">
                    {error}
                </div>
            )}

            {!loading && job && (
                <JobForm mode="edit" initialJob={job} onSuccess={(saved) => router.visit(route('jobs.show', saved.id), { replace: true })} />
            )}
        </AppShell>
    );
}
