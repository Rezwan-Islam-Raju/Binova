import { LandingSection, SectionCta, SectionIntro, TONE_RULE, eyebrowClass } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { cn } from '@/lib/utils';
import {
    Ban,
    BellOff,
    CalendarX,
    CircleHelp,
    FileStack,
    History,
    Hourglass,
    MailQuestion,
    MailX,
    RotateCcw,
    SearchX,
    TrendingDown,
    UsersRound,
    type LucideIcon,
} from 'lucide-react';

const MANAGER: [LucideIcon, string][] = [
    [FileStack, 'Hundreds of CVs, no time to read them'],
    [SearchX, 'Hard to spot who deserves a shortlist'],
    [MailX, 'Candidates never hear back in time'],
    [CalendarX, "Matching everyone's calendar takes days"],
    [BellOff, 'Interviews missed because nobody was reminded'],
    [UsersRound, 'Who interviews whom, and how, is scattered'],
    [History, 'Past applications and feedback are hard to find'],
    [TrendingDown, 'One wrong hire costs time, money and momentum'],
];

const CANDIDATE: [LucideIcon, string][] = [
    [MailQuestion, 'No confirmation that the CV arrived'],
    [Hourglass, 'Shortlisted, but told too late'],
    [Ban, 'Rejected in silence'],
    [BellOff, 'No reminder before the interview'],
    [CircleHelp, 'No clear yes or no after the interview'],
];

const LOOP = ['Wrong hire', 'Start again', 'Same work', 'Same time lost'];

function PainList({ label, items, accent }: { label: string; items: [LucideIcon, string][]; accent?: boolean }) {
    return (
        <div>
            <p className={cn(eyebrowClass, accent ? 'text-hj-paper-brand-deep' : 'text-hj-paper-muted')}>{label}</p>
            <ul className="m-0 mt-5 list-none p-0">
                {items.map(([Icon, text]) => (
                    <li key={text} className={cn('flex items-center gap-4 border-t py-3.5', TONE_RULE.paper)}>
                        <Icon aria-hidden="true" className="text-hj-paper-brand-deep size-5 shrink-0" strokeWidth={1.75} />
                        <span className="text-[1.02rem] leading-snug">{text}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function LandingProblem() {
    const lists = useLandingReveal<HTMLDivElement>();
    const loop = useLandingReveal<HTMLDivElement>();

    return (
        <LandingSection id="why" tone="paper">
            <SectionIntro
                tone="paper"
                eyebrow="The problem"
                title="Hiring shouldn't be"
                accent="this difficult."
                lede="The trouble starts the moment your job goes live."
            />

            <div ref={lists.ref} className={cn('mt-10 grid gap-10 sm:mt-14 md:grid-cols-2 md:gap-16', lists.className)}>
                <PainList label="For the hiring manager" items={MANAGER} />
                <PainList label="For the candidate" items={CANDIDATE} accent />
            </div>

            <div
                ref={loop.ref}
                className={cn(
                    'bg-hj-paper-ink text-hj-on-media mt-12 flex flex-wrap items-center gap-x-4 gap-y-3 px-6 py-5 sm:mt-16 sm:px-8',
                    loop.className,
                )}
            >
                <p className={cn(eyebrowClass, 'text-hj-on-media/55 w-full sm:w-auto')}>The result</p>
                {LOOP.map((step, index) => (
                    <span key={step} className="flex items-center gap-4">
                        <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">{step}</span>
                        {index < LOOP.length - 1 ? (
                            <span aria-hidden="true" className="text-hj-brand font-mono text-sm">
                                →
                            </span>
                        ) : (
                            <RotateCcw aria-label="and again" className="text-hj-brand size-5" strokeWidth={2} />
                        )}
                    </span>
                ))}
            </div>

            <SectionCta tone="paper" />
        </LandingSection>
    );
}
