import { LandingSection, SectionCta, SectionIntro } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

const tag =
    'inline-flex max-w-full flex-wrap items-center border border-hj-paper-ink/20 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-hj-paper-ink-soft';

const STEPS: { title: string; body: string; preview: ReactNode }[] = [
    {
        title: 'Post a job',
        body: 'Give it a title and the AI writes the rest. It goes live on your own careers page.',
        preview: (
            <span className={tag}>
                hirejudge.com/c/
                <wbr />
                your-company
            </span>
        ),
    },
    {
        title: 'AI scores every applicant',
        body: 'People apply without an account. Every CV is read, scored and ranked by fit.',
        preview: (
            <span className={tag}>
                Match score <span className="text-hj-paper-brand-deep ml-2">90 / 100</span>
            </span>
        ),
    },
    {
        title: 'Interview and hire',
        body: 'Book interviews, collect feedback, and let the emails go out for you.',
        preview: <span className={tag}>Interview · Thu 10:30 AM</span>,
    },
];

export function LandingTour() {
    const steps = useLandingReveal<HTMLOListElement>();

    return (
        <LandingSection id="how-it-works" tone="paper">
            <SectionIntro
                tone="paper"
                eyebrow="How it works"
                title="From job post to hire"
                accent="in three steps."
                lede="You post a job. HireJudge does the reading."
            />

            <ol ref={steps.ref} className={cn('bg-hj-paper-ink/15 m-0 mt-10 grid list-none gap-px p-0 sm:mt-14 md:grid-cols-3', steps.className)}>
                {STEPS.map((step, index) => (
                    <li key={step.title} className="bg-hj-paper flex flex-col p-6 lg:p-8">
                        <span className="font-display text-hj-paper-brand-deep text-4xl leading-none font-bold tracking-[-0.05em] lg:text-5xl">
                            {index + 1}
                        </span>
                        <h3 className="font-display m-0 mt-5 text-xl font-semibold tracking-[-0.03em] text-balance">{step.title}</h3>
                        <p className="text-hj-paper-muted m-0 mt-3 flex-1 text-[0.98rem] leading-[1.6]">{step.body}</p>
                        <div className="mt-6">{step.preview}</div>
                    </li>
                ))}
            </ol>
            <SectionCta tone="paper" />
        </LandingSection>
    );
}
