import { PublicShell } from '@/components/public-shell';
import { RichTextContent } from '@/components/rich-text-content';
import { PublicJobDetailSkeleton } from '@/components/skeleton';
import {
    CheckboxField,
    FormField,
    SubmitButton,
    fieldClass,
    fieldErrorClass,
    inlineLinkClass,
    submitButtonClass,
    textareaClass,
} from '@/components/ui';
import { useParams } from '@/config/useParams';
import { useUnsavedChangesGuard } from '@/config/useUnsavedChangesGuard';
import { ApiError } from '@/lib/api-client';
import { formatDeadline, formatSalary, plural } from '@/lib/format';
import { companyLogoUrl } from '@/lib/media';
import { isEmptyRichText } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { applyToJob, getPublicJob } from '../api';
import type { PublicJob, PublicJobQuestion, PublicPageMeta } from '../types';
import { RESUME_ACCEPT, validateJobApplication, validateResume, type ApplyErrors } from '../validation';

type Answer = string | string[];

const questionLabelClass = 'text-hj-text mb-1.5 block font-sans text-[15px] font-medium tracking-normal normal-case';
const optionTextClass = 'text-hj-text font-sans text-[15px] tracking-normal normal-case';
const linkClass = cn(inlineLinkClass, 'inline-flex h-11 items-center');

function fileSize(bytes: number) {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Question({
    question,
    value,
    error,
    onChange,
}: {
    question: PublicJobQuestion;
    value: Answer;
    error?: string;
    onChange: (value: Answer) => void;
}) {
    const id = `apply-q${question.id}`;
    const label = `${question.question}${question.is_required ? '' : ' (optional)'}`;
    const options = Array.isArray(question.options) ? question.options : [];
    const choices = question.type === 'boolean' ? ['Yes', 'No'] : question.type === 'single_choice' && options.length <= 4 ? options : null;
    const describedBy = error ? `${id}-error` : undefined;
    const errorText = error ? (
        <p id={`${id}-error`} className={fieldErrorClass}>
            {error}
        </p>
    ) : null;

    if (choices || question.type === 'multiple_choice') {
        const selected = Array.isArray(value) ? value : [];
        return (
            <fieldset id={id} tabIndex={-1} aria-describedby={describedBy} className="m-0 border-0 p-0 outline-none">
                <legend className={questionLabelClass}>{label}</legend>
                {choices
                    ? choices.map((option) => (
                          <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3">
                              <input
                                  type="radio"
                                  name={id}
                                  checked={value === option}
                                  onChange={() => onChange(option)}
                                  className="accent-hj-brand size-4 shrink-0"
                              />
                              <span className={optionTextClass}>{option}</span>
                          </label>
                      ))
                    : options.map((option) => (
                          <CheckboxField
                              key={option}
                              label={option}
                              checked={selected.includes(option)}
                              onChange={(on) => onChange(on ? [...selected, option] : selected.filter((item) => item !== option))}
                          />
                      ))}
                {errorText}
            </fieldset>
        );
    }

    const field = { id, value: typeof value === 'string' ? value : '', 'aria-invalid': Boolean(error), 'aria-describedby': describedBy };
    return (
        <div>
            <label htmlFor={id} className="block">
                <span className={questionLabelClass}>{label}</span>
            </label>
            {question.type === 'textarea' ? (
                <textarea {...field} rows={4} onChange={(e) => onChange(e.target.value)} className={textareaClass} />
            ) : question.type === 'single_choice' ? (
                <select {...field} onChange={(e) => onChange(e.target.value)} className={fieldClass}>
                    <option value="">Select an answer</option>
                    {options.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
            ) : (
                <input {...field} onChange={(e) => onChange(e.target.value)} className={fieldClass} />
            )}
            {errorText}
        </div>
    );
}

export default function PublicJobDetailPage() {
    const { slug } = useParams<{ slug: string }>();
    const { meta } = usePage<{ meta: PublicPageMeta | null }>().props;
    const [job, setJob] = useState<PublicJob | null>(null);
    const [loading, setLoading] = useState(Boolean(meta));
    const [notFound, setNotFound] = useState(!meta);
    const [error, setError] = useState<string | null>(null);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [resume, setResume] = useState<File | null>(null);
    const [answers, setAnswers] = useState<Record<number, Answer>>({});
    const [errors, setErrors] = useState<ApplyErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const successRef = useRef<HTMLHeadingElement>(null);

    useUnsavedChangesGuard(!submitted && Boolean(name || email || phone || resume || Object.keys(answers).length));

    useEffect(() => {
        if (!meta) return;
        let cancelled = false;
        getPublicJob(slug)
            .then((data) => {
                if (!cancelled) setJob(data);
            })
            .catch((err) => {
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) setNotFound(true);
                else setError(err instanceof ApiError ? err.message : 'Could not load this job.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [slug, meta]);

    useEffect(() => {
        if (submitted) successRef.current?.focus();
    }, [submitted]);

    const questions = useMemo(() => [...(job?.questions || [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)), [job]);

    const logo = companyLogoUrl(job?.company?.logo);
    const companyHref = job?.company?.slug ? route('company.public', job.company.slug) : route('careers.index');

    function clearError(key: string) {
        setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));
    }

    function onResume(file: File | null) {
        setResume(file);
        setErrors((prev) => ({ ...prev, resume: file ? (validateResume(file) ?? '') : '' }));
    }

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!job) return;
        const website = String(new FormData(e.currentTarget).get('website') ?? '');
        const next = validateJobApplication({ name, email, resume, questions, answers });
        setErrors(next);
        setFormError(null);
        const first = Object.keys(next)[0];
        if (first) {
            document.getElementById(`apply-${first}`)?.focus();
            return;
        }

        setSubmitting(true);
        try {
            await applyToJob(job.id, {
                name,
                email,
                phone,
                resume: resume!,
                answers: questions
                    .filter((q) => {
                        const answer = answers[q.id];
                        return answer != null && answer !== '' && !(Array.isArray(answer) && !answer.length);
                    })
                    .map((q) => ({ job_question_id: q.id, answer: answers[q.id] })),
                website,
            });
            setSubmitted(true);
        } catch (err) {
            setFormError(err instanceof ApiError ? err.message : 'Could not send your application. Check your connection and try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <PublicShell hideNav hideFooter brand={job?.company ? { name: job.company.name, logoUrl: logo, href: companyHref } : null}>
            {loading ? <PublicJobDetailSkeleton /> : null}

            <Head title={meta?.title ?? 'Job not found'} />
            {notFound ? (
                <div className="mx-auto max-w-lg py-12 text-center">
                    <h1 className="font-display text-hj-text text-[26px] font-semibold tracking-[-0.03em]">We couldn&apos;t find this job</h1>
                    <p className="text-hj-muted mt-2 text-[16px]">It may have been filled or removed.</p>
                    <Link href={route('careers.index')} className={cn(linkClass, 'mt-2')}>
                        Browse open jobs →
                    </Link>
                </div>
            ) : error ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0">{error}</p>
                    <button type="button" onClick={() => window.location.reload()} className={cn(linkClass, 'mt-1')}>
                        Try again
                    </button>
                </div>
            ) : null}

            {!loading && job ? (
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_clamp(22rem,30vw,26rem)] lg:gap-12">
                    <article>
                        <Link href={companyHref} className={linkClass}>
                            ← {job.company?.slug ? `More jobs at ${job.company.name}` : 'All jobs'}
                        </Link>

                        <h1 className="font-display text-hj-text mt-3 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-balance sm:text-[36px]">
                            {job.title}
                        </h1>

                        {job.company ? (
                            <Link href={companyHref} className="mt-4 inline-flex items-center gap-2.5 transition hover:opacity-90">
                                {logo ? (
                                    <img src={logo} alt="" className="size-10 object-cover" />
                                ) : (
                                    <span className="bg-hj-text font-display text-hj-bg flex size-10 items-center justify-center text-[13px] font-semibold">
                                        {job.company.name.slice(0, 1)}
                                    </span>
                                )}
                                <span className="text-hj-text text-[15px] font-medium">{job.company.name}</span>
                            </Link>
                        ) : null}

                        <p className="text-hj-muted-2 mt-3 text-[15px]">
                            {[
                                job.location?.name,
                                job.job_type?.name,
                                job.education_label?.name,
                                formatSalary(job),
                                job.years_of_experience ? `${job.years_of_experience}+ years experience` : null,
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                        {job.deadline || job.vacancy ? (
                            <p className="text-hj-muted-3 mt-1 text-[14px]">
                                {[
                                    job.deadline ? `Apply by ${formatDeadline(job.deadline)}` : null,
                                    job.vacancy ? plural(job.vacancy, 'opening') : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        ) : null}

                        {job.accepting_applications ? (
                            <a href="#apply" className={cn(submitButtonClass, 'mt-5 lg:hidden')}>
                                Apply now
                            </a>
                        ) : null}

                        {(
                            [
                                ['About the role', job.description],
                                ['Requirements', job.requirements],
                                ['Responsibilities', job.responsibilities],
                                ['Benefits', job.benefits],
                            ] as const
                        ).map(([label, body]) =>
                            body && !isEmptyRichText(body) ? (
                                <section key={label} className="mt-8">
                                    <h2 className="font-display text-hj-text text-[18px] font-semibold tracking-[-0.03em]">{label}</h2>
                                    <RichTextContent html={body} className="text-hj-muted mt-2 text-[15px] leading-relaxed" />
                                </section>
                            ) : null,
                        )}
                    </article>

                    <aside id="apply" className="scroll-mt-6 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto">
                        <div className="border-hj-border bg-hj-card border p-5 sm:p-6">
                            {!job.accepting_applications ? (
                                <div>
                                    <h2 className="font-display text-hj-text text-[20px] font-semibold tracking-[-0.03em]">Applications closed</h2>
                                    <p className="text-hj-muted mt-2 text-[15px] leading-relaxed">
                                        This role stopped accepting applications{job.deadline ? ` on ${formatDeadline(job.deadline)}` : ''}.
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-x-5">
                                        {job.company?.slug ? (
                                            <Link href={companyHref} className={linkClass}>
                                                Open roles at {job.company.name}
                                            </Link>
                                        ) : null}
                                        <Link href={route('careers.index')} className={linkClass}>
                                            Browse all jobs
                                        </Link>
                                    </div>
                                </div>
                            ) : submitted ? (
                                <div>
                                    <span
                                        aria-hidden
                                        className="border-hj-success-border bg-hj-success-bg text-hj-success flex size-10 items-center justify-center border text-lg"
                                    >
                                        ✓
                                    </span>
                                    <h2
                                        ref={successRef}
                                        tabIndex={-1}
                                        className="font-display text-hj-text mt-4 text-[22px] font-semibold tracking-[-0.03em] outline-none"
                                    >
                                        Application sent
                                    </h2>
                                    <p className="text-hj-muted mt-2 text-[15px] leading-relaxed">
                                        Thanks, {name.trim().split(/\s+/)[0]}. {job.company?.name ?? 'The hiring team'} will review your application
                                        for {job.title}.
                                    </p>
                                    <p className="text-hj-muted mt-2 text-[15px] leading-relaxed">
                                        A confirmation email is on its way to <span className="text-hj-text">{email.trim()}</span>. If you&apos;re
                                        shortlisted, they&apos;ll contact you by email.
                                    </p>
                                    <div className="mt-3 flex flex-wrap gap-x-5">
                                        {job.company?.slug ? (
                                            <Link href={companyHref} className={linkClass}>
                                                More roles at {job.company.name}
                                            </Link>
                                        ) : null}
                                        <Link href={route('careers.index')} className={linkClass}>
                                            Browse all jobs
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <h2 className="font-display text-hj-text text-[20px] font-semibold tracking-[-0.03em]">Apply for this role</h2>
                                    <p className="text-hj-muted mt-1 text-[14px]">Takes about 2 minutes. No account needed.</p>

                                    <form noValidate onSubmit={onSubmit} className="mt-5 space-y-4">
                                        <div aria-hidden className="sr-only">
                                            <label htmlFor="apply-website">Website</label>
                                            <input id="apply-website" name="website" tabIndex={-1} autoComplete="off" />
                                        </div>
                                        <FormField id="apply-name" label="Full name" error={errors.name}>
                                            <input
                                                id="apply-name"
                                                autoComplete="name"
                                                value={name}
                                                onChange={(e) => {
                                                    setName(e.target.value);
                                                    clearError('name');
                                                }}
                                                aria-invalid={Boolean(errors.name)}
                                                aria-describedby={errors.name ? 'apply-name-error' : undefined}
                                                className={fieldClass}
                                            />
                                        </FormField>

                                        <FormField id="apply-email" label="Email" error={errors.email}>
                                            <input
                                                id="apply-email"
                                                type="email"
                                                autoComplete="email"
                                                inputMode="email"
                                                value={email}
                                                onChange={(e) => {
                                                    setEmail(e.target.value);
                                                    clearError('email');
                                                }}
                                                aria-invalid={Boolean(errors.email)}
                                                aria-describedby={errors.email ? 'apply-email-error' : undefined}
                                                className={fieldClass}
                                            />
                                        </FormField>

                                        <FormField id="apply-phone" label="Mobile (optional)">
                                            <input
                                                id="apply-phone"
                                                type="tel"
                                                autoComplete="tel"
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                className={fieldClass}
                                            />
                                        </FormField>

                                        <FormField id="apply-resume" label="CV / Resume" error={errors.resume} hint="PDF or Word, up to 5 MB">
                                            <div
                                                className={cn(
                                                    'border-hj-border-strong bg-hj-input has-[input:focus-visible]:border-hj-brand relative flex min-h-16 items-center gap-3 border border-dashed px-4 py-3 transition',
                                                    errors.resume && 'border-hj-danger-soft',
                                                )}
                                            >
                                                <input
                                                    id="apply-resume"
                                                    type="file"
                                                    accept={RESUME_ACCEPT}
                                                    onChange={(e) => onResume(e.target.files?.[0] ?? null)}
                                                    aria-invalid={Boolean(errors.resume)}
                                                    aria-describedby={errors.resume ? 'apply-resume-error' : undefined}
                                                    className="absolute inset-0 cursor-pointer opacity-0"
                                                />
                                                <FileText aria-hidden className="text-hj-muted size-6 shrink-0" />
                                                <span className="min-w-0 flex-1">
                                                    <span className="text-hj-text block truncate text-[15px]">
                                                        {resume ? resume.name : 'Choose a file'}
                                                    </span>
                                                    <span className="text-hj-muted block text-[13px]">
                                                        {resume ? `${fileSize(resume.size)} · choose again to replace` : 'or drag it here'}
                                                    </span>
                                                </span>
                                            </div>
                                        </FormField>

                                        {questions.length ? (
                                            <div className="border-hj-border space-y-5 border-t pt-4">
                                                <p className="text-hj-muted m-0 font-mono text-[12px] tracking-[0.06em] uppercase">
                                                    A few questions from the team
                                                </p>
                                                {questions.map((question) => (
                                                    <Question
                                                        key={question.id}
                                                        question={question}
                                                        value={answers[question.id] ?? (question.type === 'multiple_choice' ? [] : '')}
                                                        error={errors[`q${question.id}`]}
                                                        onChange={(value) => {
                                                            setAnswers((prev) => ({ ...prev, [question.id]: value }));
                                                            clearError(`q${question.id}`);
                                                        }}
                                                    />
                                                ))}
                                            </div>
                                        ) : null}

                                        {formError ? (
                                            <p
                                                role="alert"
                                                className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft m-0 border px-3 py-2 text-[14px]"
                                            >
                                                {formError}
                                            </p>
                                        ) : null}

                                        <SubmitButton processing={submitting} processingLabel="Sending…" className={submitButtonClass}>
                                            Send application
                                        </SubmitButton>
                                    </form>
                                </>
                            )}
                        </div>
                    </aside>
                </div>
            ) : null}
        </PublicShell>
    );
}
