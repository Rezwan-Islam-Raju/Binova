import { PublicShell } from '@/components/public-shell';
import { PublicCompanySkeleton } from '@/components/skeleton';
import { SubmitButton, fieldClass, inlineLinkClass, secondaryButtonClass } from '@/components/ui';
import { useParams } from '@/config/useParams';
import { ApiError } from '@/lib/api-client';
import type { Company } from '@/lib/company-storage';
import { formatDeadline, formatSalary, plural } from '@/lib/format';
import { companyLogoUrl } from '@/lib/media';
import { cn } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { PublicJob } from '../../careers/types';
import { getPublicCompany, listCompanyJobs } from './api';
import type { CareersPageMeta, CompanyJobsPage } from './types';

const linkClass = cn(inlineLinkClass, 'py-3');

export default function PublicCompanyPage() {
    const { slug } = useParams<{ slug: string }>();
    const { meta } = usePage<{ meta: CareersPageMeta }>().props;
    const [company, setCompany] = useState<Company | null>(null);
    const [jobs, setJobs] = useState<PublicJob[]>([]);
    const [jobsMeta, setJobsMeta] = useState<CompanyJobsPage['meta'] | null>(null);
    const [openRoles, setOpenRoles] = useState(0);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [loadingMore, setLoadingMore] = useState(false);
    const [loading, setLoading] = useState(Boolean(meta));
    const [notFound, setNotFound] = useState(!meta);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!meta) return;
        let cancelled = false;
        Promise.all([getPublicCompany(slug), listCompanyJobs(slug)])
            .then(([companyData, jobList]) => {
                if (cancelled) return;
                setCompany(companyData);
                setJobs(jobList.items);
                setJobsMeta(jobList.meta);
                setOpenRoles(jobList.meta.total);
            })
            .catch((err) => {
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) setNotFound(true);
                else setError(err instanceof ApiError ? err.message : 'Could not load this careers page.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [slug, meta]);

    useEffect(() => {
        const next = searchInput.trim();
        if (next === search) return;
        const timer = window.setTimeout(() => {
            setSearch(next);
            listCompanyJobs(slug, { search: next }).then(
                (result) => {
                    setJobs(result.items);
                    setJobsMeta(result.meta);
                },
                () => undefined,
            );
        }, 350);
        return () => window.clearTimeout(timer);
    }, [searchInput, search, slug]);

    async function showMore() {
        if (!jobsMeta) return;
        setLoadingMore(true);
        try {
            const result = await listCompanyJobs(slug, { search, page: jobsMeta.current_page + 1 });
            setJobs((current) => [...current, ...result.items]);
            setJobsMeta(result.meta);
        } catch {
            setError('Could not load more roles.');
        } finally {
            setLoadingMore(false);
        }
    }

    const logo = companyLogoUrl(company?.logo);
    const facts = company ? [company.industry, company.size ? `${company.size} people` : null, company.address].filter(Boolean).join(' · ') : '';
    const links = company
        ? [
              { label: 'Website', href: company.website },
              { label: 'LinkedIn', href: company.linkedin },
              { label: 'Facebook', href: company.facebook },
          ].filter((link) => link.href)
        : [];
    const hasAbout = Boolean(facts || company?.description || links.length);

    return (
        <PublicShell hideNav hideFooter brand={company ? { name: company.name, logoUrl: logo, href: route('company.public', company.slug) } : null}>
            <Head title={meta?.title ?? 'Careers page not found'} />

            {notFound ? (
                <div className="mx-auto max-w-lg py-16 text-center">
                    <h1 className="font-display text-hj-text text-[28px] font-semibold tracking-[-0.03em]">
                        We couldn&apos;t find this careers page
                    </h1>
                    <p className="text-hj-muted mt-2 text-[16px]">The link may be mistyped, or the company changed its page address.</p>
                    <Link href={route('careers.index')} className={cn(linkClass, 'mt-3 inline-block')}>
                        Browse all open jobs →
                    </Link>
                </div>
            ) : loading ? (
                <PublicCompanySkeleton />
            ) : error || !company ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0">{error}</p>
                    <button type="button" onClick={() => window.location.reload()} className={cn(linkClass, 'mt-1 inline-block')}>
                        Try again
                    </button>
                </div>
            ) : (
                <>
                    <header className="mb-8 flex items-center gap-4 sm:mb-10">
                        {logo ? (
                            <img src={logo} alt="" className="size-12 shrink-0 object-cover sm:size-16" />
                        ) : (
                            <span className="bg-hj-text font-display text-hj-bg flex size-12 shrink-0 items-center justify-center text-[20px] font-semibold sm:size-16">
                                {company.name.slice(0, 1)}
                            </span>
                        )}
                        <div className="min-w-0">
                            <h1 className="font-display text-hj-text text-[28px] leading-tight font-semibold tracking-[-0.03em] sm:text-[36px]">
                                {company.name}
                            </h1>
                            <p className="text-hj-muted mt-1 text-[15px]">{openRoles ? `Hiring for ${plural(openRoles, 'role')}` : 'Careers'}</p>
                        </div>
                    </header>

                    <div className={cn('grid gap-8', hasAbout && 'lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start')}>
                        <section className="min-w-0">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-display text-hj-text text-[22px] font-semibold tracking-[-0.03em]">Open roles</h2>
                                {openRoles > 6 ? (
                                    <input
                                        type="search"
                                        aria-label={`Search ${company.name} roles`}
                                        value={searchInput}
                                        onChange={(e) => setSearchInput(e.target.value)}
                                        placeholder="Search roles…"
                                        className={cn(fieldClass, 'sm:w-64')}
                                    />
                                ) : null}
                            </div>

                            {jobs.length === 0 && search ? (
                                <div className="border-hj-border bg-hj-card text-hj-muted border px-5 py-8 text-[15px]">
                                    No roles match &ldquo;{search}&rdquo;.
                                </div>
                            ) : jobs.length === 0 ? (
                                <div className="border-hj-border bg-hj-card text-hj-muted border px-5 py-8 text-[15px]">
                                    {company.name} has no open roles right now. Check back soon
                                    {company.linkedin ? ', or follow them on LinkedIn for updates' : ''}.
                                    <Link href={route('careers.index')} className={cn(linkClass, 'mt-2 block w-fit')}>
                                        Browse other open jobs →
                                    </Link>
                                </div>
                            ) : (
                                <ul className="m-0 list-none space-y-3 p-0">
                                    {jobs.map((job) => {
                                        const details = [job.location?.name, job.job_type?.name, formatSalary(job)].filter(Boolean).join(' · ');
                                        return (
                                            <li key={job.id}>
                                                <Link
                                                    href={route('careers.show', job.public_slug)}
                                                    className="border-hj-border bg-hj-card hover:border-hj-text/40 hover:bg-hj-elevated flex items-center gap-4 border p-4 transition sm:px-5"
                                                >
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="font-display text-hj-text text-[17px] font-semibold tracking-[-0.03em] sm:text-[18px]">
                                                            {job.title}
                                                        </h3>
                                                        {details ? <p className="text-hj-muted mt-1 text-[15px]">{details}</p> : null}
                                                        {job.deadline ? (
                                                            <p className="text-hj-muted mt-1 text-[14px]">Apply by {formatDeadline(job.deadline)}</p>
                                                        ) : null}
                                                    </div>
                                                    <span className="text-hj-text shrink-0 font-mono text-[12px] tracking-[0.06em] uppercase max-sm:text-xl">
                                                        <span className="decoration-hj-brand underline decoration-2 underline-offset-4 max-sm:sr-only">
                                                            View &amp; apply
                                                        </span>{' '}
                                                        →
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                            {jobsMeta && jobsMeta.current_page < jobsMeta.last_page ? (
                                <SubmitButton
                                    type="button"
                                    processing={loadingMore}
                                    processingLabel="Loading…"
                                    onClick={() => void showMore()}
                                    className={cn(secondaryButtonClass, 'mt-4 w-full')}
                                >
                                    Show more roles ({jobsMeta.total - jobs.length} more)
                                </SubmitButton>
                            ) : null}
                        </section>

                        {hasAbout ? (
                            <aside className="border-hj-border bg-hj-card border p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
                                <h2 className="font-display text-hj-text text-[18px] font-semibold tracking-[-0.03em]">About {company.name}</h2>
                                {facts ? <p className="text-hj-muted mt-1 text-[14px]">{facts}</p> : null}
                                {company.description ? (
                                    <p className="text-hj-muted mt-3 max-w-prose text-[15px] leading-relaxed whitespace-pre-line">
                                        {company.description}
                                    </p>
                                ) : null}
                                {links.length ? (
                                    <div className="mt-2 flex flex-wrap gap-x-5">
                                        {links.map((link) => (
                                            <a key={link.label} href={link.href!} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                                {link.label} ↗
                                            </a>
                                        ))}
                                    </div>
                                ) : null}
                            </aside>
                        ) : null}
                    </div>
                </>
            )}
        </PublicShell>
    );
}
