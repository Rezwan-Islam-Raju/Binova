import type { LandingTone } from '@/components/landing/landing-section';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

const GOOD = 'text-[#4A6420]';
const LOW = 'text-[#a83b38]';
const micro = 'font-mono text-[11px] uppercase tracking-[0.06em]';

const FRAME: Record<LandingTone, string> = {
    ink: 'border border-hj-on-ink/15 bg-hj-ink-card shadow-[0_28px_56px_-36px_rgba(18,17,16,0.45)] dark:shadow-none',
    paper: 'border border-hj-paper-ink/20 bg-hj-on-media-soft shadow-[0_18px_40px_-28px_rgba(18,17,16,0.45)]',
};

function scoreTone(score: number) {
    if (score >= 80) return GOOD;
    if (score >= 60) return 'text-hj-paper-muted';
    return LOW;
}

function MockFrame({
    on,
    title,
    meta,
    label = 'Example',
    className,
    children,
}: {
    on: LandingTone;
    title: string;
    meta?: string;
    label?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('text-hj-paper-ink p-4 sm:p-5', FRAME[on], className)}>
            <div className="border-hj-paper-ink/15 flex items-start justify-between gap-3 border-b pb-3">
                <div className="min-w-0">
                    <p className={cn('text-hj-paper-muted m-0', micro)}>{label}</p>
                    <p className="font-display m-0 mt-2 text-lg leading-tight font-semibold tracking-[-0.03em]">{title}</p>
                </div>
                {meta ? <span className={cn('text-hj-paper-muted shrink-0', micro)}>{meta}</span> : null}
            </div>
            {children}
        </div>
    );
}

function Chip({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'good' | 'missing' | 'neutral' }) {
    return (
        <span
            className={cn(
                'inline-flex items-center border px-2 py-0.5 font-mono text-[11px] tracking-[0.02em]',
                tone === 'good' && 'border-[#4A6420]/35 text-[#4A6420]',
                tone === 'missing' && 'border-[#a83b38]/35 text-[#a83b38]',
                tone === 'neutral' && 'border-hj-paper-ink/20 text-hj-paper-ink-soft',
            )}
        >
            {children}
        </span>
    );
}

const SCORE_PARTS = [
    { label: 'Skills', weight: 30, value: 94 },
    { label: 'Experience', weight: 25, value: 88 },
    { label: 'Requirements', weight: 25, value: 90 },
    { label: 'Screening answers', weight: 20, value: 85 },
] as const;

const SHORTLIST = [
    { name: 'Amina Rahman', score: 90, status: 'Shortlisted', open: true },
    { name: 'Jabir Khan', score: 78, status: 'Received', open: false },
    { name: 'Lina Chowdhury', score: 61, status: 'Received', open: false },
] as const;

export function ShortlistCard({ on }: { on: LandingTone }) {
    return (
        <MockFrame on={on} title="Marketing Manager" meta="Ranked by fit">
            <ul className="m-0 list-none p-0">
                {SHORTLIST.map((person) => (
                    <li key={person.name} className="border-hj-paper-ink/15 border-b py-3 last:border-b-0 last:pb-0">
                        <div className="flex items-baseline justify-between gap-3">
                            <p className="font-display m-0 text-base font-semibold tracking-[-0.02em]">{person.name}</p>
                            <span className={cn('font-display text-lg font-semibold tracking-[-0.03em] tabular-nums', scoreTone(person.score))}>
                                {person.score}
                            </span>
                        </div>
                        <p className={cn('text-hj-paper-muted m-0 mt-1', micro)}>{person.status}</p>
                        {person.open ? (
                            <>
                                <dl className="m-0 mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                                    {SCORE_PARTS.map((part) => (
                                        <div key={part.label} className="flex items-baseline justify-between gap-2">
                                            <dt className={cn('text-hj-paper-muted', micro)}>{part.label}</dt>
                                            <dd className="m-0 font-mono text-[12px] tabular-nums">{part.value}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    <Chip tone="good">SEO</Chip>
                                    <Chip tone="good">Google Ads</Chip>
                                    <Chip tone="good">HubSpot</Chip>
                                </div>
                            </>
                        ) : null}
                    </li>
                ))}
            </ul>
        </MockFrame>
    );
}

const ANSWERS = [
    { question: 'Can you start within 30 days?', answer: 'Yes', fit: 'Strong fit', good: true },
    { question: 'Years managing a team?', answer: '2 years', fit: 'Partial fit', good: false },
] as const;

export function CandidateReportCard({ on }: { on: LandingTone }) {
    return (
        <MockFrame on={on} title="Amina Rahman" meta="Marketing Manager">
            <div className="border-hj-paper-ink/15 flex items-end justify-between gap-4 border-b py-4">
                <div>
                    <p className={cn('text-hj-paper-muted m-0', micro)}>Overall match</p>
                    <p className={cn('font-display m-0 mt-1 text-5xl leading-none font-bold tracking-[-0.05em]', GOOD)}>
                        90
                        <span className="text-hj-paper-muted ml-1 font-mono text-[12px] font-normal tracking-[0.06em]">/ 100</span>
                    </p>
                </div>
                <p className={cn('text-hj-paper-muted m-0 text-right', micro)}>
                    You decide
                    <br />
                    the next step
                </p>
            </div>

            <ul className="border-hj-paper-ink/15 m-0 list-none space-y-3 border-b p-0 py-4">
                {SCORE_PARTS.map((part) => (
                    <li key={part.label}>
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm font-medium">
                                {part.label}
                                <span className="text-hj-paper-muted ml-2 font-mono text-[11px]">{part.weight}%</span>
                            </span>
                            <span className="font-mono text-[12px] tabular-nums">{part.value}</span>
                        </div>
                        <div className="bg-hj-paper-ink/10 mt-1.5 h-1.5" aria-hidden="true">
                            <div className="bg-hj-paper-brand-deep h-full" style={{ width: `${part.value}%` }} />
                        </div>
                    </li>
                ))}
            </ul>

            <div className="border-hj-paper-ink/15 grid gap-4 border-b py-4 sm:grid-cols-2">
                <div>
                    <p className={cn('text-hj-paper-muted m-0', micro)}>Matched</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        <Chip tone="good">SEO</Chip>
                        <Chip tone="good">Google Ads</Chip>
                        <Chip tone="good">HubSpot</Chip>
                        <Chip tone="good">Content strategy</Chip>
                    </div>
                </div>
                <div>
                    <p className={cn('text-hj-paper-muted m-0', micro)}>Missing</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        <Chip tone="missing">Salesforce</Chip>
                        <Chip tone="missing">B2B experience</Chip>
                    </div>
                </div>
            </div>

            <ul className="border-hj-paper-ink/15 m-0 list-none space-y-2.5 border-b p-0 py-4">
                {ANSWERS.map((item) => (
                    <li key={item.question} className="flex items-start justify-between gap-3 text-sm">
                        <span>
                            <span className="text-hj-paper-muted block">{item.question}</span>
                            <span className="block font-medium">{item.answer}</span>
                        </span>
                        <span className={cn('shrink-0 pt-0.5', micro, item.good ? GOOD : 'text-hj-paper-muted')}>{item.fit}</span>
                    </li>
                ))}
            </ul>

            <p className="text-hj-paper-ink-soft m-0 pt-4 text-sm leading-[1.55]">
                Six years in paid and organic growth with strong SEO results. Less experience with B2B sales tools.
            </p>
        </MockFrame>
    );
}

export function JobPostCard({ on }: { on: LandingTone }) {
    return (
        <MockFrame on={on} label="Your careers page" title="Brightpath Studio" meta="3 open roles">
            <div className="py-4">
                <p className="font-display m-0 text-base font-semibold tracking-[-0.02em]">Marketing Manager</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                    <Chip>Full-time</Chip>
                    <Chip>Remote</Chip>
                    <Chip>$3,000–4,000 / month</Chip>
                </div>
                <p className={cn('text-hj-paper-muted m-0 mt-3', micro)}>Apply by 30 Oct · 1 vacancy</p>
            </div>
            <div className="border-hj-paper-ink/15 border-t pt-4">
                <p className={cn('text-hj-paper-muted m-0', micro)}>Screening questions</p>
                <ul className="m-0 mt-2 list-none space-y-1.5 p-0 text-sm">
                    <li className="flex justify-between gap-3">
                        <span>Can you start within 30 days?</span>
                        <span className="text-hj-paper-muted">Yes / No</span>
                    </li>
                    <li className="flex justify-between gap-3">
                        <span>Which channels have you managed?</span>
                        <span className="text-hj-paper-muted">Multiple choice</span>
                    </li>
                </ul>
                <span className="bg-hj-paper-ink text-hj-on-media mt-4 inline-flex h-9 items-center px-4 font-mono text-[11px] tracking-[0.06em] uppercase">
                    Apply now
                </span>
            </div>
        </MockFrame>
    );
}

const STAGES = [
    { label: 'Received', count: 24 },
    { label: 'Shortlisted', count: 8 },
    { label: 'Interview', count: 4 },
    { label: 'Selected', count: 2 },
    { label: 'Hired', count: 1 },
] as const;

export function PipelineCard({ on }: { on: LandingTone }) {
    const max = STAGES[0].count;

    return (
        <MockFrame on={on} title="Marketing Manager" meta="Pipeline">
            <ul className="m-0 list-none space-y-3 p-0 pt-4">
                {STAGES.map((stage, index) => (
                    <li key={stage.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-3">
                        <span className={cn('text-hj-paper-muted', micro)}>{stage.label}</span>
                        <div className="bg-hj-paper-ink/[0.06] h-6" aria-hidden="true">
                            <div
                                className={cn('h-full', index === STAGES.length - 1 ? 'bg-hj-paper-brand-deep' : 'bg-hj-paper-ink/70')}
                                style={{ width: `${Math.max(6, (stage.count / max) * 100)}%` }}
                            />
                        </div>
                        <span className="text-right font-mono text-[12px] tabular-nums">{stage.count}</span>
                    </li>
                ))}
            </ul>
            <div className="border-hj-paper-ink/15 mt-4 border-t pt-3 text-sm">
                <p className="m-0">
                    <span className="font-medium">Note by Sara:</span>{' '}
                    <span className="text-hj-paper-ink-soft">Great portfolio. Move to interview.</span>
                </p>
                <p className={cn('text-hj-paper-muted m-0 mt-1', micro)}>Received → Shortlisted · today</p>
            </div>
        </MockFrame>
    );
}

export function InterviewCard({ on }: { on: LandingTone }) {
    return (
        <MockFrame on={on} title="Interview · Amina Rahman" meta="Video call">
            <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 py-4">
                <div className="border-hj-paper-ink/20 border text-center">
                    <p className={cn('border-hj-paper-ink/15 text-hj-paper-muted m-0 border-b py-1', micro)}>Thu</p>
                    <p className="font-display m-0 py-1.5 text-2xl leading-none font-bold">16</p>
                </div>
                <div className="text-sm">
                    <p className="m-0 font-medium">10:30 AM</p>
                    <p className="text-hj-paper-muted m-0 mt-1">Invite sent · reminder tomorrow</p>
                    <div className="mt-2 flex items-center gap-1.5">
                        {['SK', 'RH'].map((initials) => (
                            <span
                                key={initials}
                                className="bg-hj-paper-ink/10 inline-flex size-7 items-center justify-center rounded-full font-mono text-[10px]"
                            >
                                {initials}
                            </span>
                        ))}
                        <span className="text-hj-paper-muted ml-1">2 interviewers</span>
                    </div>
                </div>
            </div>
            <div className="border-hj-paper-ink/15 border-t pt-4">
                <p className={cn('text-hj-paper-muted m-0', micro)}>Result</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="font-mono text-sm tracking-[0.2em]" aria-label="Rating 4 out of 5">
                        ★★★★<span className="text-hj-paper-ink/25">★</span>
                    </span>
                    <span className={cn(GOOD, micro)}>Recommend: hire</span>
                </div>
                <p className="text-hj-paper-ink-soft m-0 mt-2 text-sm">Clear thinking on budget and channels. Strong culture fit.</p>
            </div>
        </MockFrame>
    );
}

export function EmailCard({ on }: { on: LandingTone }) {
    return (
        <MockFrame on={on} label="Email template" title="Call for interview" meta="11 templates">
            <dl className="border-hj-paper-ink/15 m-0 space-y-1.5 border-b py-4 text-sm">
                <div className="flex gap-2">
                    <dt className="text-hj-paper-muted w-14 shrink-0">From</dt>
                    <dd className="m-0">careers@brightpath.co</dd>
                </div>
                <div className="flex gap-2">
                    <dt className="text-hj-paper-muted w-14 shrink-0">To</dt>
                    <dd className="m-0">amina@example.com</dd>
                </div>
                <div className="flex gap-2">
                    <dt className="text-hj-paper-muted w-14 shrink-0">Subject</dt>
                    <dd className="m-0 font-medium">Interview invitation: Marketing Manager</dd>
                </div>
            </dl>
            <p className="text-hj-paper-ink-soft m-0 py-4 text-sm leading-[1.6]">
                Hi Amina, thanks for applying. We'd like to invite you to a video interview on Thursday at 10:30 AM…
            </p>
            <p className={cn('border-hj-paper-ink/15 m-0 border-t pt-3', GOOD, micro)}>Sent · saved to Amina's history</p>
        </MockFrame>
    );
}

const TEAM = [
    { initials: 'RH', name: 'Rafi Hossain', role: 'Owner' },
    { initials: 'SK', name: 'Sara Karim', role: 'Admin' },
    { initials: 'NA', name: 'Nadia Alam', role: 'Member' },
] as const;

const INSIGHTS = [
    { label: 'New applicants to review', count: 6 },
    { label: 'Interviews awaiting feedback', count: 2 },
    { label: 'Ready to hire', count: 1 },
] as const;

export function TeamCard({ on }: { on: LandingTone }) {
    return (
        <MockFrame on={on} title="BrightPath hiring team" meta="Team">
            <ul className="border-hj-paper-ink/15 m-0 list-none space-y-2.5 border-b p-0 py-4">
                {TEAM.map((person) => (
                    <li key={person.name} className="flex items-center gap-3 text-sm">
                        <span className="bg-hj-paper-ink/10 inline-flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-[10px]">
                            {person.initials}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">{person.name}</span>
                        <span className={cn('text-hj-paper-muted', micro)}>{person.role}</span>
                    </li>
                ))}
            </ul>
            <p className={cn('text-hj-paper-muted m-0 pt-4', micro)}>Needs your attention</p>
            <ul className="m-0 mt-2 list-none space-y-1.5 p-0">
                {INSIGHTS.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-hj-paper-ink-soft">{item.label}</span>
                        <span className="font-mono text-[12px] tabular-nums">{item.count}</span>
                    </li>
                ))}
            </ul>
        </MockFrame>
    );
}
