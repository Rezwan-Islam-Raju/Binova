import { LandingSection, SectionIntro, eyebrowClass } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { SubmitButton } from '@/components/ui';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { sendContactMessage } from '@/pages/landing/api';
import { landingCtaHeight, landingCtaPrimary } from '@/pages/landing/styles';
import type { ContactPayload } from '@/pages/landing/types';
import { validateContact } from '@/pages/landing/validation';
import { FormEvent, useState } from 'react';

const SUPPORT_EMAIL = 'support@hirejudge.com';

const TOPICS = [
    { value: 'pricing', label: 'Pricing & plans' },
    { value: 'product', label: 'Product question' },
    { value: 'account', label: 'Help with my account' },
    { value: 'other', label: 'Something else' },
] as const;

const field =
    'w-full rounded-none border border-hj-paper-ink/25 bg-hj-on-media-soft px-3.5 text-sm text-hj-paper-ink outline-none transition placeholder:text-hj-paper-muted focus:border-hj-paper-ink';

const label = cn(eyebrowClass, 'text-hj-paper-muted mb-2 block');

const EMPTY_CONTACT: ContactPayload = {
    name: '',
    email: '',
    topic: '',
    message: '',
    website: '',
};

export function LandingContact() {
    const form = useLandingReveal<HTMLFormElement>();
    const [data, setData] = useState<ContactPayload>(EMPTY_CONTACT);
    const [processing, setProcessing] = useState(false);
    const [thanks, setThanks] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    function update<K extends keyof ContactPayload>(key: K, value: ContactPayload[K]) {
        setData((current) => ({ ...current, [key]: value }));
    }

    async function onSubmit(event: FormEvent) {
        event.preventDefault();
        setError(null);

        const validationError = validateContact(data);
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        try {
            await sendContactMessage(data);
            setData(EMPTY_CONTACT);
            setThanks('Thanks! We got your message and will reply by email.');
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
        } finally {
            setProcessing(false);
        }
    }

    return (
        <LandingSection id="contact" tone="paper">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(20rem,1.1fr)] lg:gap-16 xl:gap-24">
                <div>
                    <SectionIntro tone="paper" eyebrow="Contact" title="Still have questions?" accent="We're happy to help." />

                    <p className="text-hj-paper-muted m-0 mt-6 text-[0.98rem]">
                        Or email us at{' '}
                        <a
                            href={`mailto:${SUPPORT_EMAIL}?subject=HireJudge%20question`}
                            className="text-hj-paper-ink decoration-hj-paper-brand-deep font-medium underline decoration-2 underline-offset-4"
                        >
                            {SUPPORT_EMAIL}
                        </a>
                        .
                    </p>
                </div>

                <form
                    ref={form.ref}
                    onSubmit={onSubmit}
                    noValidate
                    className={cn('border-hj-paper-ink/20 bg-hj-paper-via/60 border p-5 sm:p-7', form.className)}
                >
                    {thanks ? (
                        <p role="status" className="mb-6 border border-[#4A6420]/30 bg-[#D8EE9F]/55 px-3.5 py-3 text-sm text-[#4A6420]">
                            {thanks}
                        </p>
                    ) : null}

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="contact-name" className={label}>
                                Name
                            </label>
                            <input
                                id="contact-name"
                                type="text"
                                name="name"
                                autoComplete="name"
                                required
                                value={data.name}
                                onChange={(event) => update('name', event.target.value)}
                                className={cn(field, 'h-11')}
                                placeholder="Your name"
                            />
                        </div>

                        <div>
                            <label htmlFor="contact-email" className={label}>
                                Email
                            </label>
                            <input
                                id="contact-email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                required
                                value={data.email}
                                onChange={(event) => update('email', event.target.value)}
                                className={cn(field, 'h-11')}
                                placeholder="you@company.com"
                            />
                        </div>
                    </div>

                    <div className="mt-5">
                        <label htmlFor="contact-topic" className={label}>
                            Topic
                        </label>
                        <select
                            id="contact-topic"
                            name="topic"
                            required
                            value={data.topic}
                            onChange={(event) => update('topic', event.target.value as ContactPayload['topic'])}
                            className={cn(field, 'h-11', data.topic === '' && 'text-hj-paper-muted')}
                        >
                            <option value="" disabled>
                                What's this about?
                            </option>
                            {TOPICS.map((topic) => (
                                <option key={topic.value} value={topic.value}>
                                    {topic.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mt-5">
                        <label htmlFor="contact-message" className={label}>
                            Message
                        </label>
                        <textarea
                            id="contact-message"
                            name="message"
                            required
                            rows={5}
                            value={data.message}
                            onChange={(event) => update('message', event.target.value)}
                            className={cn(field, 'min-h-[8.5rem] resize-y py-3 leading-relaxed')}
                            placeholder="Tell us about your team and what you're hiring for…"
                        />
                    </div>

                    <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                        <label htmlFor="contact-website">Leave this field empty</label>
                        <input
                            id="contact-website"
                            type="text"
                            name="website"
                            tabIndex={-1}
                            autoComplete="off"
                            value={data.website}
                            onChange={(event) => update('website', event.target.value)}
                        />
                    </div>

                    {error ? (
                        <p role="alert" className="m-0 mt-6 border border-[#a83b38]/30 bg-[#a83b38]/10 px-3.5 py-3 text-sm text-[#a83b38]">
                            {error}
                        </p>
                    ) : null}

                    <SubmitButton
                        processing={processing}
                        processingLabel="Sending…"
                        className={cn(landingCtaPrimary, landingCtaHeight, 'mt-6 w-full px-5 disabled:opacity-60 sm:w-auto')}
                    >
                        Send message
                    </SubmitButton>
                </form>
            </div>
        </LandingSection>
    );
}
