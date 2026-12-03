import { PublicShell } from '@/components/public-shell';
import { CareersListSkeleton } from '@/components/skeleton';
import { fieldClass, inlineLinkClass, secondaryButtonClass, submitButtonClass } from '@/components/ui';
import { ApiError } from '@/lib/api-client';
import { formatDeadline, formatSalary, plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Head, Link, usePage, useRemember } from '@inertiajs/react';
import { SearchIcon } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { listPublicJobs } from './api';
import type { PublicJob, PublicPageMeta } from './types';

export default function CareersPage() {
    const { meta } = usePage<{ meta: PublicPageMeta }>().props;
    const [search, setSearch] = useRemember('', 'careers.search');
    const [page, setPage] = useRemember(1, 'careers.page');
    const [searchInput, setSearchInput] = useState(search);
    const [jobs, setJobs] = useState<PublicJob[]>([]);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const searchRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        listPublicJobs({ search: search || undefined, per_page: 12, page })
            .then((result) => {
                if (cancelled) return;
                if (!result.items.length && page > 1) return setPage(1);
                setJobs(result.items);
                setTotal(result.meta?.total ?? result.items.length);
                setLastPage(result.meta?.last_page ?? 1);
            })
            .catch((err) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load jobs.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [search, page, reloadKey, setPage]);

    function onSearch(e: FormEvent) {
        e.preventDefault();
        setPage(1);
        setSearch(searchInput.trim());
    }

    function clearSearch() {
        setSearchInput('');
        setSearch('');
        setPage(1);
    }

    function goToPage(next: number) {
        setPage(next);
        searchRef.current?.scrollIntoView();
    }

    return (
        <PublicShell>
            <Head title={meta.title} />
            <section className="mb-8 max-w-2xl">
                <p className="text-hj-muted font-mono text-[12px] tracking-[0.06em] uppercase">Jobs on HireJudge</p>
                <h1 className="font-display text-hj-text mt-2 text-[34px] leading-tight font-semibold tracking-[-0.03em] sm:text-[42px]">
                    Find your next role
                </h1>
                <p className="text-hj-muted mt-3 text-[16px] leading-relaxed">
                    Browse open roles from companies hiring with HireJudge. Apply in minutes, no account needed.
                </p>
            </section>

            <form ref={searchRef} onSubmit={onSearch} role="search" className="mb-6 flex max-w-2xl scroll-mt-4 gap-2">
                <div className="relative min-w-0 flex-1">
                    <input
                        type="search"
                        aria-label="Search jobs"
                        maxLength={255}
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Title, company or location"
                        className={cn(fieldClass, 'sm:h-12 [&::-webkit-search-cancel-button]:hidden', searchInput && 'pr-11')}
                    />
                    {searchInput ? (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={clearSearch}
                            className="text-hj-muted hover:text-hj-text absolute inset-y-0 right-0 w-11"
                        >
                            <span className="text-base">✕</span>
                        </button>
                    ) : null}
                </div>
                <button type="submit" className={cn(submitButtonClass, 'w-auto shrink-0 max-sm:w-11 max-sm:px-0')}>
                    <SearchIcon aria-hidden className="size-5 sm:hidden" />
                    <span className="max-sm:sr-only">Search</span>
                </button>
            </form>

            {loading ? (
                <CareersListSkeleton className="lg:grid-cols-2" />
            ) : error ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0">{error}</p>
                    <button
                        type="button"
                        onClick={() => setReloadKey((key) => key + 1)}
                        className={cn(inlineLinkClass, 'mt-1 inline-flex h-11 items-center')}
                    >
                        Try again
                    </button>
                </div>
            ) : jobs.length === 0 ? (
                <div className="border-hj-border bg-hj-card border px-5 py-10 text-center">
                    <p className="text-hj-text m-0 text-[16px] font-medium">{search ? `No jobs match "${search}"` : 'No open roles right now'}</p>
                    <p className="text-hj-muted m-0 mt-1 text-[15px]">
                        {search ? 'Try a different job title, company or city.' : 'New roles are posted often. Check back soon.'}
                    </p>
                    {search ? (
                        <button type="button" onClick={clearSearch} className={cn(inlineLinkClass, 'mt-2 inline-flex h-11 items-center')}>
                            Clear search
                        </button>
                    ) : null}
                </div>
            ) : (
                <>
                    <p className="text-hj-muted mb-3 text-[14px]" aria-live="polite">
                        {search ? `${plural(total, 'role')} for "${search}"` : `${plural(total, 'open role')}`}
                        {lastPage > 1 ? ` · page ${page} of ${lastPage}` : ''}
                    </p>

                    <ul className="m-0 grid list-none gap-3 p-0 lg:grid-cols-2">
                        {jobs.map((job) => {
                            const details = [job.company?.name, job.location?.name, job.job_type?.name].filter(Boolean).join(' · ');
                            const extra = [formatSalary(job), job.deadline ? `Apply by ${formatDeadline(job.deadline)}` : null]
                                .filter(Boolean)
                                .join(' · ');
                            return (
                                <li key={job.id}>
                                    <Link
                                        href={route('careers.show', job.public_slug)}
                                        className="border-hj-border bg-hj-card hover:border-hj-text/40 hover:bg-hj-elevated flex h-full items-center gap-4 border p-4 transition sm:px-5"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <h2 className="font-display text-hj-text text-[17px] font-semibold tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[18px]">
                                                {job.title}
                                            </h2>
                                            {details ? <p className="text-hj-muted mt-1 text-[15px]">{details}</p> : null}
                                            {extra ? <p className="text-hj-muted mt-1 text-[14px]">{extra}</p> : null}
                                        </div>
                                        <span className="text-hj-text shrink-0 font-mono text-[12px] tracking-[0.06em] uppercase max-sm:text-xl">
                                            <span className="decoration-hj-brand underline decoration-2 underline-offset-4 max-sm:sr-only">
                                                Apply
                                            </span>{' '}
                                            →
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>

                    {lastPage > 1 ? (
                        <div className="mt-6 flex items-center justify-between gap-3 sm:justify-center">
                            <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)} className={secondaryButtonClass}>
                                ← Prev
                            </button>
                            <span className="text-hj-muted font-mono text-[12px] tracking-[0.06em] uppercase">
                                {page} / {lastPage}
                            </span>
                            <button type="button" disabled={page >= lastPage} onClick={() => goToPage(page + 1)} className={secondaryButtonClass}>
                                Next →
                            </button>
                        </div>
                    ) : null}
                </>
            )}
        </PublicShell>
    );
}
