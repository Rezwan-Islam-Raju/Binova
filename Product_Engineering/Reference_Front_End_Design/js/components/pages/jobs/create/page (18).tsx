import { AppShell } from '@/components/app-shell';
import { JobForm } from '@/components/job-form';
import { inlineLinkClass } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';

export default function NewJobPage() {
    const { auth } = usePage<SharedData>().props;

    return (
        <AppShell title="Create job" subtitle="Draft a role, add screening questions, then publish when ready">
            {auth.user?.company_id ? (
                <JobForm mode="create" onSuccess={(job) => router.visit(route('jobs.show', job.id), { replace: true })} />
            ) : (
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Jobs are posted on your company&apos;s careers page.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            )}
        </AppShell>
    );
}
