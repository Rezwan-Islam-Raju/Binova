import { LandingSection, SectionIntro, TONE_RULE } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { usePlanFacts } from '@/components/landing/use-plan-facts';
import { cn } from '@/lib/utils';

const FAQS = [
    {
        question: 'How does the AI score candidates?',
        answer: 'It reads the CV and the screening answers and compares them with your job post. You get one score out of 100, the matched and missing skills, and a short summary.',
    },
    {
        question: 'Does the AI decide on its own?',
        answer: 'Only if you switch autopilot on for that job. Then it shortlists above your score, and rejects below it if you allow that. Leave it off and the AI only scores, so every call stays yours.',
    },
    {
        question: 'Do candidates need an account to apply?',
        answer: 'No. They open your careers page, answer your questions and upload a CV. PDF, DOC and DOCX up to 5 MB.',
    },
    {
        question: "Can emails come from my company's address?",
        answer: 'Yes. Connect your own mail server in settings, or use HireJudge mail with nothing to set up.',
    },
    {
        question: 'Can my whole team use it?',
        answer: 'Yes, at no extra cost per person. Owners handle billing, Admins run everything else, and Members work on jobs, applicants and interviews.',
    },
    {
        question: 'How can I pay?',
        answer: 'Prices are in US dollars. Pay by Visa, Mastercard or American Express, securely through SSLCommerz. Plans never renew on their own.',
    },
] as const;

export function LandingFaq() {
    const list = useLandingReveal<HTMLDivElement>();
    const { trialDays, monthly, yearly, money } = usePlanFacts();
    const faqs = [
        ...FAQS.slice(0, 4),
        {
            question: `What happens after the ${trialDays}-day free trial?`,
            answer: `Choose the monthly (${money(monthly)}) or yearly (${money(yearly)}) plan to keep going. The trial doesn't need a credit card, so you're never charged automatically when it ends.`,
        },
        ...FAQS.slice(4),
    ];

    return (
        <LandingSection id="faq" tone="ink">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 xl:gap-24">
                <SectionIntro
                    tone="ink"
                    eyebrow="FAQ"
                    title="Questions,"
                    accent="answered."
                    lede={
                        <>
                            Can't find what you need?{' '}
                            <a href="#contact" className="text-hj-on-ink decoration-hj-brand underline decoration-2 underline-offset-4">
                                Send us a message
                            </a>
                            .
                        </>
                    }
                />

                <div ref={list.ref} className={cn('border-b', TONE_RULE.ink, list.className)}>
                    {faqs.map((item) => (
                        <details key={item.question} className={cn('group border-t', TONE_RULE.ink)}>
                            <summary className="font-display focus-visible:text-hj-ink-accent flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1.05rem] font-semibold tracking-[-0.02em] outline-none [&::-webkit-details-marker]:hidden">
                                {item.question}
                                <span
                                    aria-hidden="true"
                                    className="text-hj-ink-accent shrink-0 font-mono text-xl leading-none transition-transform group-open:rotate-45"
                                >
                                    +
                                </span>
                            </summary>
                            <p className="text-hj-on-ink-soft m-0 max-w-[40rem] pb-6 text-[0.98rem] leading-[1.65]">{item.answer}</p>
                        </details>
                    ))}
                </div>
            </div>
        </LandingSection>
    );
}
