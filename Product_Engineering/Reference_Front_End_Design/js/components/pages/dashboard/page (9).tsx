import { AppShell, AvatarBubble, StatusPill } from '@/components/app-shell';
import { dateKeyOf } from '@/components/interview-calendar';
import { MatchingScore } from '@/components/matching-score';
import { DashboardSkeleton } from '@/components/skeleton';
import { inlineLinkClass, secondaryButtonClass, submitButtonClass } from '@/components/ui';
import { useCompanyClock } from '@/config/useCompanyClock';
import { ApiError } from '@/lib/api-client';
import { copyLink } from '@/lib/clipboard';
import { formatCount, formatDateTime, formatDeadline, interviewDateKey, interviewTypeLabel, plural } from '@/lib/format';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { getDashboardOverview, shortlistCandidate } from './api';
import type {
    DashboardApplicant,
    DashboardInsights,
    DashboardOverview,
    DashboardSetup,
    JobHealthRow,
    PeriodCount,
    QualityBand,
    UpcomingInterviewRow,
} from './types';

const cardClass = 'border border-hj-border bg-hj-card';
const headingClass = 'font-display text-hj-text text-[20px] font-semibold tracking-[-0.03em]';
const subClass = 'text-hj-muted mt-0.5 text-[13px]';
const linkClass = cn(inlineLinkClass, 'inline-flex h-11 shrink-0 items-center');
const DAY = 86_400_000;

function daysUntil(value: string, today: string) {
    return Math.round((new Date(`${value}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / DAY);
}

function dayKey(today: string, offset: number) {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() + offset);
    return dateKeyOf(date);
}

function trend({ current, previous }: PeriodCount, days: number) {
    if (!previous) return { main: current ? 'Up from 0' : 'No change', rest: `in the previous ${days} days`, tone: '' };
    const change = Math.round(((current - previous) / previous) * 100);
    if (!change) return { main: 'No change', rest: `vs previous ${days} days`, tone: '' };
    return {
        main: `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}%`,
        rest: `vs previous ${days} days`,
        tone: change > 0 ? 'text-hj-success' : 'text-hj-danger-soft',
    };
}

function warningLabel(job: JobHealthRow, today: string) {
    if (job.warning === 'expired') return 'Deadline passed, still published';
    if (job.warning === 'closing_soon' && job.deadline) {
        const days = daysUntil(job.deadline, today);
        return days ? `Closes in ${plural(days, 'day')}` : 'Closes today';
    }
    if (job.warning === 'filled') return 'All openings filled';
    if (job.warning === 'quiet') return 'No new applicants in 7 days';
    return null;
}

function interviewTime(value: string, withDay: boolean) {
    const date = new Date(value.replace(' ', 'T'));
    return date.toLocaleString(
        undefined,
        withDay ? { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } : { hour: 'numeric', minute: '2-digit' },
    );
}

function SectionHeader({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
    return (
        <div className="border-hj-border flex flex-wrap items-center justify-between gap-x-4 border-b px-5 py-3">
            <div className="py-1">
                <h2 className={headingClass}>{title}</h2>
                <p className={subClass}>{sub}</p>
            </div>
            {children}
        </div>
    );
}

function SmartLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
    return href.startsWith('#') ? (
        <a href={href} className={className}>
            {children}
        </a>
    ) : (
        <Link href={href} className={className}>
            {children}
        </Link>
    );
}

function SetupGuide({ setup, onHide }: { setup: DashboardSetup; onHide?: () => void }) {
    const steps = [
        {
            done: setup.has_company,
            title: 'Create your company profile',
            detail: 'Your company name and details appear on every job you post.',
            href: route('settings.company'),
            action: 'Set up company',
        },
        {
            done: setup.has_profile,
            title: 'Add your logo and a short description',
            detail: 'Candidates are more likely to apply to a company they recognise.',
            href: route('settings.company'),
            action: 'Edit profile',
        },
        {
            done: setup.has_job,
            title: 'Create your first job',
            detail: 'Add the role, requirements and any screening questions.',
            href: route('jobs.new'),
            action: 'Create job',
        },
        {
            done: setup.has_published_job,
            title: 'Publish it',
            detail: 'Published jobs appear on your careers page and the HireJudge job board.',
            href: route('jobs.index', { status: 'draft' }),
            action: 'Publish a draft',
        },
        {
            done: setup.has_applicant,
            title: 'Get your first applicant',
            detail: 'Share your careers page on LinkedIn, Facebook or your website.',
            copy: setup.careers_url,
            action: 'Copy careers link',
        },
        {
            done: setup.has_interviewer,
            title: 'Add your interviewers',
            detail: 'Invite them to interviews when you schedule one.',
            href: route('settings.interviewers'),
            action: 'Add interviewers',
        },
    ];
    const done = steps.filter((step) => step.done).length;
    const next = steps.findIndex((step) => !step.done);

    return (
        <section className={cardClass}>
            <SectionHeader title="Get set up to hire" sub={`${done} of ${steps.length} done`}>
                {onHide ? (
                    <button type="button" onClick={onHide} className="text-hj-nav hover:text-hj-text h-11 px-1">
                        Hide guide
                    </button>
                ) : null}
            </SectionHeader>
            <div className="bg-hj-border-soft h-1">
                <div className="bg-hj-brand h-full transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
            </div>
            <ol className="m-0 grid list-none p-0 lg:grid-cols-2 2xl:grid-cols-3">
                {steps.map((step, index) => (
                    <li key={step.title} className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3', index === next && 'bg-hj-elevated')}>
                        <span
                            aria-hidden
                            className={cn(
                                'flex size-7 shrink-0 items-center justify-center border font-mono text-[12px]',
                                step.done
                                    ? 'border-hj-success-border bg-hj-success-bg text-hj-success'
                                    : index === next
                                      ? 'border-hj-brand text-hj-text'
                                      : 'border-hj-border text-hj-muted',
                            )}
                        >
                            {step.done ? '✓' : index + 1}
                        </span>
                        <div className="min-w-0 flex-1 basis-48">
                            <p className={cn('m-0 text-[15px]', step.done ? 'text-hj-muted line-through' : 'text-hj-text font-medium')}>
                                {step.title}
                                <span className="sr-only">{step.done ? ' (done)' : ''}</span>
                            </p>
                            {step.done ? null : <p className="text-hj-muted m-0 text-[13px]">{step.detail}</p>}
                        </div>
                        {step.done ? null : step.copy ? (
                            <button type="button" onClick={() => void copyLink(step.copy!, 'Careers page link copied.')} className={cn(linkClass, 'ml-11 sm:ml-0')}>
                                {step.action}
                            </button>
                        ) : step.href ? (
                            <Link href={step.href} className={cn(linkClass, 'ml-11 sm:ml-0')}>
                                {step.action} →
                            </Link>
                        ) : null}
                    </li>
                ))}
            </ol>
        </section>
    );
}

function AttentionCard({ overview }: { overview: DashboardOverview }) {
    const a = overview.attention;
    const oldest = a.oldest_to_review_at ? Math.floor((Date.now() - new Date(a.oldest_to_review_at).getTime()) / DAY) : null;
    const review = route('applications.index', { status: 'received', sort: 'best_match' });
    const items = [
        {
            count: a.to_review,
            title: 'New applicants to review',
            detail: oldest ? `Oldest has waited ${plural(oldest, 'day')}` : 'Applied recently',
            href: review,
            action: 'Review',
        },
        {
            count: a.strong_matches,
            title: 'Strong matches not reviewed',
            detail: 'AI match score 75 or higher',
            href: route('applications.index', { status: 'received', score_min: 75, sort: 'best_match' }),
            action: 'See matches',
        },
        {
            count: a.needs_feedback,
            title: 'Interviews awaiting feedback',
            detail: 'The interview time has passed',
            href: route('interviews.index', { view: 'feedback' }),
            action: 'Add feedback',
        },
        {
            count: a.ready_to_hire,
            title: 'Ready to hire',
            detail: 'Selected and waiting for your decision',
            href: route('applications.index', { status: 'selected' }),
            action: 'Decide',
        },
        {
            count: a.closing_soon,
            title: 'Jobs closing within 7 days',
            detail: 'Extend the deadline or plan to close',
            href: '#job-health',
            action: 'View jobs',
        },
        { count: a.no_applicants, title: 'Jobs with no applicants', detail: 'Published over a week ago', href: '#job-health', action: 'View jobs' },
        {
            count: a.drafts,
            title: 'Unfinished drafts',
            detail: 'Publish them to start getting applicants',
            href: route('jobs.index', { status: 'draft' }),
            action: 'Publish',
        },
    ].filter((item) => item.count > 0);

    return (
        <section className={cardClass}>
            <SectionHeader title="Needs your attention" sub={items.length ? 'Start at the top' : "You're all caught up"} />
            {items.length ? (
                <ul className="m-0 grid list-none gap-3 p-4 sm:p-5 lg:grid-cols-2 2xl:grid-cols-3">
                    {items.map((item) => {
                        return (
                            <li key={item.title}>
                                <SmartLink
                                    href={item.href}
                                    className="border-hj-border hover:border-hj-text/40 hover:bg-hj-elevated flex h-full items-center gap-4 border px-4 py-3 transition"
                                >
                                    <span className="font-display text-hj-text min-w-8 text-[26px] font-semibold tabular-nums">
                                        {formatCount(item.count)}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="text-hj-text block text-[15px] font-medium">{item.title}</span>
                                        <span className="text-hj-muted block text-[13px]">{item.detail}</span>
                                    </span>
                                    <span className="text-hj-text shrink-0 font-mono text-[12px] tracking-[0.06em] uppercase max-sm:text-xl">
                                        <span className="decoration-hj-brand underline decoration-2 underline-offset-4 max-sm:sr-only">
                                            {item.action}
                                        </span>{' '}
                                        →
                                    </span>
                                </SmartLink>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="text-hj-muted m-0 px-5 py-8 text-[15px]">
                    Nothing needs you right now. New applicants, interviews waiting for feedback and jobs about to close will show up here.
                </p>
            )}
        </section>
    );
}

function PeriodPicker({ value, onChange }: { value: number; onChange: (days: number) => void }) {
    return (
        <div role="group" aria-label="Time range" className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-hj-muted text-[14px]">Numbers for the last</span>
            <div className="border-hj-border flex border">
                {PERIODS.map((days) => (
                    <button
                        key={days}
                        type="button"
                        aria-pressed={value === days}
                        onClick={() => onChange(days)}
                        className="text-hj-nav hover:text-hj-text aria-pressed:bg-hj-brand aria-pressed:text-hj-paper-ink h-11 px-4 transition"
                    >
                        {days} days
                    </button>
                ))}
            </div>
        </div>
    );
}

function KpiCards({ overview }: { overview: DashboardOverview }) {
    const k = overview.kpis;
    const days = overview.insights.days;
    const cards = [
        {
            label: 'New applicants',
            value: k.new_applicants.current,
            hint: `Last ${days} days`,
            trend: trend(k.new_applicants, days),
            href: route('applications.index'),
        },
        {
            label: 'Open jobs',
            value: k.open_jobs,
            hint: k.plan_job_limit ? `of ${k.plan_job_limit} on your plan` : 'Accepting applications',
            href: route('jobs.index', { status: 'published' }),
        },
        { label: 'Interviews', value: k.interviews_week, hint: 'Next 7 days', note: `${formatCount(k.interviews_today)} today`, href: '#interviews' },
        {
            label: 'Hires',
            value: k.hires.current,
            hint: `Last ${days} days`,
            trend: trend(k.hires, days),
            href: route('applications.index', { status: 'hired' }),
        },
    ];

    return (
        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {cards.map((card) => (
                <SmartLink key={card.label} href={card.href} className={cn(cardClass, 'hover:border-hj-text/40 block px-4 py-4 transition sm:px-5')}>
                    <p className="text-hj-muted m-0 truncate font-mono text-[11px] tracking-[0.06em] uppercase">{card.label}</p>
                    <p className="font-display text-hj-text m-0 mt-2 text-[30px] leading-none font-semibold tracking-[-0.03em]">
                        {formatCount(card.value)}
                    </p>
                    <p className="text-hj-muted m-0 mt-2 text-[13px]">{card.hint}</p>
                    {card.trend ? (
                        <p className={cn('text-hj-muted m-0 text-[13px]', card.trend.tone)}>
                            {card.trend.main}
                            <span className="max-sm:sr-only"> {card.trend.rest}</span>
                        </p>
                    ) : card.note ? (
                        <p className="text-hj-muted m-0 text-[13px]">{card.note}</p>
                    ) : null}
                </SmartLink>
            ))}
        </section>
    );
}

function InterviewRow({ row, today, overdue }: { row: UpcomingInterviewRow; today: string; overdue?: boolean }) {
    const details = [row.jobTitle, interviewTypeLabel(row.type), row.interviewer !== '—' ? row.interviewer : null].filter(Boolean).join(' · ');
    return (
        <li className="grid gap-x-4 px-5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center">
            <span className="text-hj-muted pt-1 font-mono text-[12px] sm:pt-0">
                {interviewTime(row.scheduled_at, overdue || !isNearDay(row, today))}
            </span>
            <div className="min-w-0">
                <Link
                    href={route('applications.show', row.applicationId)}
                    className="text-hj-text inline-block py-1 text-[15px] font-medium hover:underline"
                >
                    {row.candidate}
                </Link>
                <p className="text-hj-muted m-0 text-[13px] sm:truncate">{details}</p>
            </div>
            {overdue ? (
                <Link href={route('applications.show', row.applicationId)} className={linkClass}>
                    Add feedback
                </Link>
            ) : row.meeting_link ? (
                <a href={row.meeting_link} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    Join ↗
                </a>
            ) : null}
        </li>
    );
}

function isNearDay(row: UpcomingInterviewRow, today: string) {
    const key = interviewDateKey(row.scheduled_at);
    return key === today || key === dayKey(today, 1);
}

function InterviewsCard({ overview }: { overview: DashboardOverview }) {
    const { today } = useCompanyClock();
    const tomorrow = dayKey(today, 1);
    const upcoming = (test: (key: string) => boolean) => overview.upcomingInterviews.filter((row) => test(interviewDateKey(row.scheduled_at)));
    const moreFeedback = overview.attention.needs_feedback - overview.overdueInterviews.length;
    const groups = [
        { label: `Awaiting feedback · ${overview.attention.needs_feedback}`, rows: overview.overdueInterviews, overdue: true },
        { label: 'Today', rows: upcoming((key) => key === today) },
        { label: 'Tomorrow', rows: upcoming((key) => key === tomorrow) },
        { label: 'Coming up', rows: upcoming((key) => key > tomorrow) },
    ].filter((group) => group.rows.length);

    return (
        <section id="interviews" className={cn(cardClass, 'scroll-mt-20')}>
            <SectionHeader title="Interviews" sub="Waiting for feedback and coming up next">
                <Link href={route('interviews.index')} className={linkClass}>
                    View all
                </Link>
            </SectionHeader>

            {groups.length ? (
                <div className="py-2">
                    {groups.map((group) => (
                        <div key={group.label} className="py-2">
                            <h3
                                className={cn(
                                    'm-0 px-5 font-mono text-[11px] tracking-[0.06em] uppercase',
                                    group.overdue ? 'text-hj-danger-soft' : 'text-hj-muted',
                                )}
                            >
                                {group.label}
                            </h3>
                            <ul className="m-0 list-none p-0">
                                {group.rows.map((row) => (
                                    <InterviewRow key={row.id} row={row} today={today} overdue={group.overdue} />
                                ))}
                            </ul>
                            {group.overdue && moreFeedback > 0 && (
                                <Link href={route('interviews.index', { view: 'feedback' })} className={cn(linkClass, 'mx-5')}>
                                    {moreFeedback} more awaiting feedback
                                </Link>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-hj-muted m-0 px-5 py-8 text-[15px]">No upcoming interviews. Schedule one from a candidate&apos;s page.</p>
            )}
        </section>
    );
}

function JobHealthCard({ overview }: { overview: DashboardOverview }) {
    const { today } = useCompanyClock();
    return (
        <section id="job-health" className={cn(cardClass, 'scroll-mt-20')}>
            <SectionHeader title="Open jobs" sub="Jobs that need attention are listed first">
                <Link href={route('jobs.index', { status: 'published' })} className={linkClass}>
                    All jobs
                </Link>
            </SectionHeader>
            {overview.jobHealth.length ? (
                <ul className="divide-hj-border-soft m-0 list-none divide-y p-0">
                    {overview.jobHealth.map((job) => {
                        const warning = warningLabel(job, today);
                        const meta = [
                            job.location,
                            job.deadline ? `Apply by ${formatDeadline(job.deadline)}` : null,
                            job.avg_match != null ? `Avg match ${job.avg_match}` : null,
                        ]
                            .filter(Boolean)
                            .join(' · ');
                        const stats = [
                            { label: 'Applicants', value: job.applicants, note: job.new_applicants ? `+${job.new_applicants} this week` : null },
                            { label: 'To review', value: job.to_review },
                            { label: 'Interviewing', value: job.interviewing },
                            { label: 'Hired', value: job.vacancy ? `${job.hired} / ${job.vacancy}` : job.hired },
                        ];
                        return (
                            <li key={job.id} className="gap-x-6 px-5 py-4 xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-center">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <Link
                                            href={route('jobs.show', job.id)}
                                            className="text-hj-text inline-block py-1 text-[16px] font-medium [overflow-wrap:anywhere] hover:underline"
                                        >
                                            {job.title}
                                        </Link>
                                        {meta ? <p className="text-hj-muted m-0 mt-0.5 text-[13px]">{meta}</p> : null}
                                        {warning ? (
                                            <span
                                                className={cn(
                                                    'mt-2 inline-block border px-2 py-0.5 text-[12px]',
                                                    job.warning === 'expired'
                                                        ? 'border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft'
                                                        : 'border-hj-brand-border bg-hj-brand-bg text-hj-text',
                                                )}
                                            >
                                                {warning}
                                            </span>
                                        ) : null}
                                    </div>
                                    {job.to_review ? (
                                        <Link
                                            href={route('applications.index', { status: 'received', job: job.id, sort: 'best_match' })}
                                            className={linkClass}
                                        >
                                            Review
                                        </Link>
                                    ) : null}
                                </div>
                                <dl className="m-0 mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:mt-0">
                                    {stats.map((stat) => (
                                        <div key={stat.label} className="border-hj-border-soft border px-3 py-2">
                                            <dt className="text-hj-muted font-mono text-[11px] tracking-[0.06em] uppercase">{stat.label}</dt>
                                            <dd className="font-display text-hj-text m-0 text-[18px] font-semibold">
                                                {stat.value}
                                                {stat.note ? (
                                                    <span className="text-hj-success ml-2 font-sans text-[12px] font-normal">{stat.note}</span>
                                                ) : null}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="text-hj-muted m-0 px-5 py-8 text-[15px]">
                    No published jobs yet.{' '}
                    <Link href={route('jobs.new')} className={linkClass}>
                        Create a job
                    </Link>
                </p>
            )}
        </section>
    );
}

function RecentApplicantsCard({ overview }: { overview: DashboardOverview }) {
    return (
        <section className={cardClass}>
            <SectionHeader title="Recent applicants" sub="Latest candidates across all jobs">
                <Link href={route('applications.index')} className={linkClass}>
                    View all
                </Link>
            </SectionHeader>
            {overview.recentApplicants.length ? (
                <ul className="divide-hj-border-soft m-0 list-none divide-y p-0">
                    {overview.recentApplicants.map((app) => (
                        <li key={app.id} className="flex items-center gap-3 px-5 py-3">
                            <AvatarBubble name={app.name} />
                            <div className="min-w-0 flex-1">
                                <Link
                                    href={route('applications.show', app.id)}
                                    className="text-hj-text block truncate py-1 text-[15px] font-medium hover:underline"
                                >
                                    {app.name}
                                </Link>
                                <p className="text-hj-muted m-0 truncate text-[13px]">
                                    {app.job?.title || '—'} · {formatDateTime(app.applied_at || app.created_at)}
                                </p>
                            </div>
                            <MatchingScore
                                score={app.ats_score}
                                years={app.experience_years}
                                months={app.experience_months}
                                className="w-40 shrink-0 max-md:hidden"
                            />
                            <StatusPill status={app.status} />
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-hj-muted m-0 px-5 py-8 text-[15px]">No applicants yet. Share your careers page to start receiving applications.</p>
            )}
        </section>
    );
}

const BANDS: Record<QualityBand['key'], { label: string; tone: string }> = {
    excellent: { label: 'Excellent', tone: 'bg-hj-success' },
    good: { label: 'Good', tone: 'bg-hj-brand' },
    fair: { label: 'Fair', tone: 'bg-hj-muted-3' },
    low: { label: 'Low', tone: 'bg-hj-danger-soft' },
};

function duration(hours: number | null) {
    if (hours == null) return '—';
    if (hours < 1) return 'Under 1 hour';
    return hours < 48 ? plural(Math.round(hours), 'hour') : plural(Math.round(hours / 24), 'day');
}

function dayLabel(date: string) {
    return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function TopCandidatesCard({ overview, onChanged }: { overview: DashboardOverview; onChanged: () => void }) {
    const [busyId, setBusyId] = useState<number | null>(null);

    async function shortlist(app: DashboardApplicant) {
        setBusyId(app.id);
        try {
            await shortlistCandidate(app.id);
            toastSuccess(`${app.name} shortlisted.`);
            onChanged();
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not shortlist this candidate.');
        } finally {
            setBusyId(null);
        }
    }

    return (
        <section className={cardClass}>
            <SectionHeader title="Top candidates" sub="Highest AI match, not yet interviewed">
                <Link href={route('applications.index', { sort: 'best_match' })} className={linkClass}>
                    All by best match
                </Link>
            </SectionHeader>
            {overview.topCandidates.length ? (
                <ul className="divide-hj-border-soft m-0 list-none divide-y p-0">
                    {overview.topCandidates.map((app) => (
                        <li key={app.id} className="flex items-center gap-3 px-5 py-3">
                            <AvatarBubble name={app.name} className="h-8 w-8 text-[11px] max-sm:hidden" />
                            <div className="min-w-0 flex-1">
                                <Link
                                    href={route('applications.show', app.id)}
                                    className="text-hj-text block truncate py-1 text-[15px] font-medium hover:underline"
                                >
                                    {app.name}
                                </Link>
                                <p className="text-hj-muted m-0 truncate text-[13px]">
                                    <span className="text-hj-text md:hidden">Match {app.ats_score} · </span>
                                    {app.job?.title || '—'}
                                </p>
                            </div>
                            <MatchingScore
                                score={app.ats_score}
                                years={app.experience_years}
                                months={app.experience_months}
                                className="w-40 shrink-0 max-md:hidden"
                            />
                            {app.available_actions.some((item) => item.action === 'shortlist') ? (
                                <button
                                    type="button"
                                    disabled={busyId === app.id}
                                    onClick={() => void shortlist(app)}
                                    className={cn(secondaryButtonClass, 'shrink-0 px-3')}
                                >
                                    {busyId === app.id ? 'Saving…' : 'Shortlist'}
                                </button>
                            ) : (
                                <StatusPill status={app.status} />
                            )}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-hj-muted m-0 px-5 py-8 text-[15px]">
                    No scored candidates waiting. They appear here once the AI has scored their CV.
                </p>
            )}
        </section>
    );
}

function FunnelCard({ insights }: { insights: DashboardInsights }) {
    const f = insights.funnel;
    const stages = [
        ['Applied', f.applied],
        ['Shortlisted', f.shortlisted],
        ['Interview', f.interview],
        ['Selected', f.selected],
        ['Hired', f.hired],
    ] as const;

    return (
        <section className={cardClass}>
            <SectionHeader title="Hiring funnel" sub={`How far applicants from the last ${insights.days} days got`} />
            {f.applied ? (
                <div className="space-y-3 p-5">
                    {stages.map(([label, count], index) => {
                        const [previousLabel, previous] = stages[Math.max(0, index - 1)];
                        return (
                            <div key={label}>
                                <p className="m-0 flex justify-between gap-3 text-[14px]">
                                    <span className="text-hj-text">{label}</span>
                                    <span className="text-hj-muted tabular-nums">
                                        {formatCount(count)}
                                        {index && previous ? ` · ${Math.round((count / previous) * 100)}% of ${previousLabel.toLowerCase()}` : ''}
                                    </span>
                                </p>
                                <div className="bg-hj-border-soft mt-1 h-2.5">
                                    <div className="bg-hj-brand h-full" style={{ width: `${(count / f.applied) * 100}%` }} />
                                </div>
                            </div>
                        );
                    })}
                    <p className="text-hj-muted m-0 text-[13px]">Rejected {formatCount(f.rejected)}</p>
                </div>
            ) : (
                <p className="text-hj-muted m-0 px-5 py-8 text-[15px]">The funnel fills in as candidates apply and move forward.</p>
            )}
        </section>
    );
}

function QualityCard({ insights }: { insights: DashboardInsights }) {
    const { bands, pending } = insights.quality;
    const scored = bands.reduce((sum, band) => sum + band.count, 0);

    return (
        <section className={cardClass}>
            <SectionHeader title="Candidate quality" sub={`AI match scores · last ${insights.days} days`} />
            <div className="@container p-5">
                {scored ? (
                    <div className="flex h-3 gap-px" aria-hidden>
                        {bands
                            .filter((band) => band.count)
                            .map((band) => (
                                <div key={band.key} className={BANDS[band.key].tone} style={{ flexGrow: band.count }} />
                            ))}
                    </div>
                ) : (
                    <p className="text-hj-muted m-0 text-[15px]">No scored applicants yet.</p>
                )}
                <ul className="m-0 mt-4 grid list-none gap-2 p-0 @min-[18rem]:grid-cols-2">
                    {bands.map((band) => (
                        <li key={band.key}>
                            <Link
                                href={route('applications.index', { score_min: band.min, score_max: band.max, sort: 'best_match' })}
                                className="border-hj-border-soft hover:border-hj-text/40 flex items-center gap-3 border px-3 py-2"
                            >
                                <span className={cn('size-2.5 shrink-0', BANDS[band.key].tone)} />
                                <span className="min-w-0 flex-1">
                                    <span className="text-hj-text block text-[14px]">{BANDS[band.key].label}</span>
                                    <span className="text-hj-muted block text-[12px]">
                                        {band.min}–{band.max}
                                    </span>
                                </span>
                                <span className="font-display text-hj-text text-[18px] font-semibold">{formatCount(band.count)}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
                {pending ? <p className="text-hj-muted m-0 mt-3 text-[13px]">{plural(pending, 'applicant')} waiting for AI analysis</p> : null}
            </div>
        </section>
    );
}

function TrendCard({ insights }: { insights: DashboardInsights }) {
    const { bucket, points } = insights.trend;
    const max = Math.max(1, ...points.map((point) => point.count));
    const total = points.reduce((sum, point) => sum + point.count, 0);
    const name = (date: string) => (bucket === 'week' ? `Week of ${dayLabel(date)}` : dayLabel(date));

    return (
        <section className={cardClass}>
            <SectionHeader title={`Applications per ${bucket}`} sub={`${plural(total, 'applicant')} in the last ${insights.days} days`} />
            <div className="p-5">
                <div className={cn('flex h-36 items-end', points.length > 14 ? 'gap-px' : 'gap-1 sm:gap-1.5')}>
                    {points.map((point, index) => (
                        <div key={point.date} title={`${name(point.date)}: ${point.count}`} className="flex h-full flex-1 flex-col justify-end">
                            <span className="sr-only">
                                {name(point.date)}: {plural(point.count, 'applicant')}
                            </span>
                            <div
                                className={cn('min-h-0.5', index === points.length - 1 ? 'bg-hj-brand' : 'bg-hj-brand/40')}
                                style={{ height: `${(point.count / max) * 100}%` }}
                            />
                        </div>
                    ))}
                </div>
                <p className="text-hj-muted m-0 mt-2 flex justify-between font-mono text-[11px] tracking-[0.06em] uppercase">
                    <span>{points.length ? dayLabel(points[0].date) : ''}</span>
                    <span>
                        {bucket === 'week' ? 'This week' : 'Today'} · {points.at(-1)?.count ?? 0}
                    </span>
                </p>
            </div>
        </section>
    );
}

function SpeedCard({ insights }: { insights: DashboardInsights }) {
    const s = insights.speed;
    const rows = [
        { label: 'Time to first review', value: duration(s.first_review_hours), note: 'From applying to your first decision' },
        { label: 'Time to hire', value: s.hire_days == null ? '—' : plural(Math.round(s.hire_days), 'day'), note: 'From applying to hired' },
        {
            label: 'Interview feedback',
            value: s.feedback_rate == null ? '—' : `${Math.round(s.feedback_rate)}%`,
            note: 'Past interviews with a result',
        },
    ];

    return (
        <section className={cardClass}>
            <SectionHeader title="Hiring speed" sub={`Averages over the last ${insights.days} days`} />
            <dl className="divide-hj-border-soft m-0 divide-y">
                {rows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 px-5 py-3">
                        <dt className="min-w-0">
                            <span className="text-hj-text block text-[15px]">{row.label}</span>
                            <span className="text-hj-muted block text-[13px]">{row.note}</span>
                        </dt>
                        <dd className="font-display text-hj-text m-0 shrink-0 text-[22px] font-semibold">{row.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

const GUIDE_KEY = 'hirejudge.setup-guide-hidden';
const DAYS_KEY = 'hirejudge.dashboard-days';
const PERIODS = [7, 30, 90];

function greeting(name?: string) {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const first = name?.trim().split(/\s+/)[0];
    return first ? `${part}, ${first}` : part;
}

export default function DashboardPage() {
    const { auth } = usePage<SharedData>().props;
    const [overview, setOverview] = useState<DashboardOverview | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [days, setDays] = useState(() => {
        try {
            const saved = Number(localStorage.getItem(DAYS_KEY));
            return PERIODS.includes(saved) ? saved : 30;
        } catch {
            return 30;
        }
    });
    const [guideHidden, setGuideHidden] = useState(() => {
        try {
            return localStorage.getItem(GUIDE_KEY) === '1';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        let cancelled = false;
        setError(null);
        setLoading(true);
        getDashboardOverview(days)
            .then((data) => {
                if (!cancelled) setOverview(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load the dashboard.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [reloadKey, days]);

    function changeDays(next: number) {
        setDays(next);
        try {
            localStorage.setItem(DAYS_KEY, String(next));
        } catch {
            return;
        }
    }

    function hideGuide() {
        setGuideHidden(true);
        try {
            localStorage.setItem(GUIDE_KEY, '1');
        } catch {
            return;
        }
    }

    const setup = overview?.setup;
    const setupDone = setup ? Object.entries(setup).every(([key, value]) => key === 'careers_url' || value) : true;
    const started = Boolean(setup?.has_job);
    const hasApplicants = Boolean(setup?.has_applicant);

    return (
        <AppShell
            title="Dashboard"
            subtitle={greeting(auth.user?.name)}
            actions={
                <Link href={route('jobs.new')} className={cn(submitButtonClass, 'h-10 w-auto sm:h-10')}>
                    Create job
                </Link>
            }
        >
            {error ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0">{error}</p>
                    <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={cn(linkClass, 'mt-1')}>
                        Try again
                    </button>
                </div>
            ) : !overview || !setup ? (
                <DashboardSkeleton />
            ) : (
                <div aria-busy={loading} className={cn('space-y-6 transition-opacity', loading && 'opacity-60')}>
                    {!setupDone && (!guideHidden || !started) ? <SetupGuide setup={setup} onHide={started ? hideGuide : undefined} /> : null}
                    {started ? (
                        <>
                            <AttentionCard overview={overview} />
                            <PeriodPicker value={days} onChange={changeDays} />
                            <KpiCards overview={overview} />
                            <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2 [&>:only-child]:col-span-full">
                                <InterviewsCard overview={overview} />
                                {hasApplicants ? <TopCandidatesCard overview={overview} onChanged={() => setReloadKey((key) => key + 1)} /> : null}
                            </div>
                            <JobHealthCard overview={overview} />
                        </>
                    ) : null}
                    {hasApplicants ? (
                        <>
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 2xl:grid-cols-4">
                                <FunnelCard insights={overview.insights} />
                                <QualityCard insights={overview.insights} />
                                <TrendCard insights={overview.insights} />
                                <SpeedCard insights={overview.insights} />
                            </div>
                            <RecentApplicantsCard overview={overview} />
                        </>
                    ) : null}
                </div>
            )}
        </AppShell>
    );
}
