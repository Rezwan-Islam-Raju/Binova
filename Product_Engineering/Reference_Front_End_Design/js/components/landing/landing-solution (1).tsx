import { LandingSection, SectionCta, SectionIntro, eyebrowClass } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { cn } from '@/lib/utils';
import {
    BellRing,
    CalendarCheck,
    ClipboardCheck,
    FileText,
    History,
    LayoutDashboard,
    ListFilter,
    MessageSquareText,
    ScanSearch,
    Send,
    Trophy,
    UserRoundCheck,
    UsersRound,
    type LucideIcon,
} from 'lucide-react';

const FLOW: [LucideIcon, string][] = [
    [FileText, 'Application'],
    [ScanSearch, 'Screening'],
    [ListFilter, 'Shortlisting'],
    [MessageSquareText, 'Communication'],
    [CalendarCheck, 'Interview'],
    [ClipboardCheck, 'Evaluation'],
    [Trophy, 'Hiring'],
];

const HELPS: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: ScanSearch, title: 'AI resume screening', body: 'Every CV scored against your job. No manual reading.' },
    { icon: UserRoundCheck, title: 'Smart shortlisting', body: 'Best matches first, with the reasons shown.' },
    { icon: Send, title: 'Automated candidate emails', body: 'Received, shortlisted, rejected: sent on time.' },
    { icon: CalendarCheck, title: 'Interview scheduling', body: 'Book once. Everyone gets the invite.' },
    { icon: BellRing, title: 'Automatic reminders', body: 'Candidate and panel reminded the day before.' },
    { icon: UsersRound, title: 'Interviewer management', body: 'Assign the panel. Collect ratings and feedback.' },
    { icon: History, title: 'Complete candidate history', body: 'Past applications, notes and results on one profile.' },
    { icon: LayoutDashboard, title: 'One hiring workspace', body: 'Track every job and candidate in one place.' },
];

export function LandingSolution() {
    const flow = useLandingReveal<HTMLDivElement>();
    const cards = useLandingReveal<HTMLUListElement>();

    return (
        <LandingSection id="meet-hirejudge" tone="ink">
            <SectionIntro tone="ink" eyebrow="Meet HireJudge" title="Your whole hiring process," accent="in one AI-powered place." />

            <div ref={flow.ref} className={cn('mt-10 sm:mt-14', flow.className)}>
                <ol className="m-0 flex list-none flex-wrap items-center gap-x-2 gap-y-3 p-0">
                    {FLOW.map(([Icon, step], index) => (
                        <li key={step} className="flex items-center gap-2">
                            <span className="border-hj-on-ink/20 text-hj-on-ink-soft inline-flex items-center gap-2 border px-3 py-2 text-sm">
                                <Icon aria-hidden="true" className="text-hj-ink-accent size-4" strokeWidth={1.75} />
                                {step}
                            </span>
                            {index < FLOW.length - 1 ? (
                                <span aria-hidden="true" className="text-hj-on-ink-muted font-mono text-sm">
                                    →
                                </span>
                            ) : null}
                        </li>
                    ))}
                </ol>
                <p className={cn(eyebrowClass, 'text-hj-on-ink-muted mt-4')}>All in one place</p>
            </div>

            <ul
                ref={cards.ref}
                className={cn('bg-hj-on-ink/15 m-0 mt-10 grid list-none gap-px p-0 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4', cards.className)}
            >
                {HELPS.map(({ icon: Icon, title, body }) => (
                    <li key={title} className="bg-hj-ink-surface p-6 lg:p-7">
                        <span className="bg-hj-brand/15 inline-flex size-10 items-center justify-center">
                            <Icon aria-hidden="true" className="text-hj-ink-accent size-5" strokeWidth={1.75} />
                        </span>
                        <h3 className="font-display m-0 mt-5 text-[1.05rem] font-semibold tracking-[-0.02em]">{title}</h3>
                        <p className="text-hj-on-ink-soft m-0 mt-2 text-[0.95rem] leading-[1.5]">{body}</p>
                    </li>
                ))}
            </ul>

            <SectionCta tone="ink" />
        </LandingSection>
    );
}
