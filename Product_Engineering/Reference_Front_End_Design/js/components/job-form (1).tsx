import { ConfirmDialog } from '@/components/confirm-dialog';
import { SettingsSection } from '@/components/settings-nav';
import { JobFormSkeleton } from '@/components/skeleton';
import {
    CheckboxField,
    FormField,
    SubmitButton,
    fieldClass,
    fieldErrorClass,
    fieldHintClass,
    fieldLabelClass,
    inlineLinkClass,
    secondaryButtonClass,
    submitButtonClass,
    textareaClass,
} from '@/components/ui';
import { useCompanyClock } from '@/config/useCompanyClock';
import { useUnsavedChangesGuard } from '@/config/useUnsavedChangesGuard';
import { ApiError } from '@/lib/api-client';
import { isEmptyRichText } from '@/lib/rich-text';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import {
    addJobQuestion,
    createJob,
    deleteJobQuestion,
    draftJob,
    publishJob,
    toJobPayload,
    toQuestionInput,
    updateJob,
    updateJobQuestion,
} from '@/pages/jobs/api';
import type { DraftQuestion, JobFormErrors, JobFormValues, JobItem, JobQuestion, JobQuestionType } from '@/pages/jobs/types';
import { needsOptions, validateJob } from '@/pages/jobs/validation';
import { createLookup, listLookups } from '@/pages/settings/jobs/api';
import type { LookupItem, LookupKind } from '@/pages/settings/jobs/types';
import { lookupMaxLength, validateLookupName } from '@/pages/settings/jobs/validation';
import { Link } from '@inertiajs/react';
import { FormEvent, Suspense, lazy, useEffect, useState } from 'react';

const RichTextEditor = lazy(() => import('@/components/rich-text-editor').then((mod) => ({ default: mod.RichTextEditor })));

const QUESTION_TYPES: { value: JobQuestionType; label: string }[] = [
    { value: 'text', label: 'Short text' },
    { value: 'textarea', label: 'Long text' },
    { value: 'single_choice', label: 'Single choice' },
    { value: 'multiple_choice', label: 'Multiple choice' },
    { value: 'boolean', label: 'Yes / No' },
];

const LOOKUP_KINDS: LookupKind[] = ['job_types', 'locations', 'education', 'currencies', 'salary_periods'];
const NEW_OPTION = '__new__';
const EMPTY_LOOKUPS = Object.fromEntries(LOOKUP_KINDS.map((kind) => [kind, []])) as unknown as Record<LookupKind, LookupItem[]>;

const toDateInput = (value?: string | null) => (value ? value.slice(0, 10) : '');
const lookupId = (item?: { id: number } | null, id?: number | null) => String(item?.id ?? id ?? '');
const numberText = (value?: number | null) => (value != null ? String(value) : '');

function toValues(job?: JobItem | null): JobFormValues {
    return {
        title: job?.title ?? '',
        description: job?.description ?? '',
        requirements: job?.requirements ?? '',
        responsibilities: job?.responsibilities ?? '',
        benefits: job?.benefits ?? '',
        job_type_id: lookupId(job?.job_type, job?.job_type_id),
        location_id: lookupId(job?.location, job?.location_id),
        education_label_id: lookupId(job?.education_label, job?.education_label_id),
        years_of_experience: numberText(job?.years_of_experience),
        salary_min: numberText(job?.salary_min),
        salary_max: numberText(job?.salary_max),
        salary_currency: job?.salary_currency ?? '',
        salary_period_id: lookupId(job?.salary_period, job?.salary_period_id),
        is_salary_visible: job?.is_salary_visible ?? true,
        is_salary_negotiable: job?.is_salary_negotiable ?? false,
        auto_screen: job?.auto_screen ?? false,
        auto_screen_min_score: job?.auto_screen_min_score ? String(job.auto_screen_min_score) : '70',
        auto_reject: job?.auto_reject ?? false,
        vacancy: job ? numberText(job.vacancy) : '1',
        deadline: toDateInput(job?.deadline),
    };
}

const draftFromQuestion = (question: JobQuestion, key: string): DraftQuestion => ({
    key,
    id: question.id,
    question: question.question,
    type: (question.type as JobQuestionType) || 'text',
    optionsText: (question.options ?? []).join('\n'),
    is_required: Boolean(question.is_required),
});

const questionSignature = (draft: DraftQuestion) => JSON.stringify([draft.question.trim(), draft.type, draft.optionsText.trim(), draft.is_required]);

const initialDrafts = (job?: JobItem | null) =>
    (job?.questions ?? []).map((question, index) => draftFromQuestion(question, `existing-${question.id}-${index}`));

function focusFirstError(errors: JobFormErrors) {
    const first = Object.keys(errors)[0];
    if (!first) return false;
    document.getElementById(first)?.focus();
    toastError('Please fix the highlighted fields.');
    return true;
}

function RichTextField({
    id,
    label,
    value,
    onChange,
    placeholder,
    error,
    hint,
    minHeightClass,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    error?: string;
    hint?: string;
    minHeightClass: string;
}) {
    return (
        <FormField id={id} label={label} error={error} hint={hint}>
            <Suspense fallback={<div className={cn('border-hj-border bg-hj-card/60 animate-pulse border', minHeightClass)} aria-hidden />}>
                <RichTextEditor id={id} value={value} onChange={onChange} placeholder={placeholder} minHeightClass={minHeightClass} />
            </Suspense>
        </FormField>
    );
}

function LookupSelect({
    id,
    label,
    kind,
    items,
    value,
    byName = false,
    error,
    onChange,
    onCreated,
}: {
    id: string;
    label: string;
    kind: LookupKind;
    items: LookupItem[];
    value: string;
    byName?: boolean;
    error?: string;
    onChange: (value: string) => void;
    onCreated: (item: LookupItem) => void;
}) {
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState('');
    const [nameError, setNameError] = useState<string>();
    const [saving, setSaving] = useState(false);
    const optionValue = (item: LookupItem) => (byName ? item.name : String(item.id));
    const missingCurrent = byName && value && !items.some((item) => item.name === value);

    function cancel() {
        setAdding(false);
        setName('');
        setNameError(undefined);
    }

    async function add() {
        const found = validateLookupName(name, kind, items);
        if (found) {
            setNameError(found);
            return;
        }
        setSaving(true);
        try {
            const created = await createLookup(kind, name);
            onCreated(created);
            onChange(optionValue(created));
            toastSuccess(`"${created.name}" added.`);
            cancel();
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not add it.');
        } finally {
            setSaving(false);
        }
    }

    const message = nameError ?? error;

    return (
        <div>
            <label htmlFor={id} className={fieldLabelClass}>
                {label}
            </label>
            {adding ? (
                <div className="flex flex-wrap gap-2">
                    <input
                        id={id}
                        value={name}
                        autoFocus
                        maxLength={lookupMaxLength(kind)}
                        autoCapitalize={byName ? 'characters' : 'sentences'}
                        placeholder={byName ? 'e.g. USD' : `New ${label.toLowerCase()}`}
                        onChange={(e) => {
                            setName(e.target.value);
                            setNameError(undefined);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                void add();
                            }
                            if (e.key === 'Escape') cancel();
                        }}
                        aria-invalid={message ? true : undefined}
                        aria-describedby={message ? `${id}-error` : undefined}
                        className={cn(fieldClass, 'basis-full')}
                    />
                    <SubmitButton
                        type="button"
                        processing={saving}
                        processingLabel="Adding…"
                        onClick={() => void add()}
                        className={cn(secondaryButtonClass, 'flex-1')}
                    >
                        Add
                    </SubmitButton>
                    <button type="button" onClick={cancel} className={cn(secondaryButtonClass, 'flex-1 border-transparent')}>
                        Cancel
                    </button>
                </div>
            ) : (
                <select
                    id={id}
                    value={value}
                    onChange={(e) => (e.target.value === NEW_OPTION ? setAdding(true) : onChange(e.target.value))}
                    aria-invalid={message ? true : undefined}
                    aria-describedby={message ? `${id}-error` : undefined}
                    className={fieldClass}
                >
                    {byName ? null : <option value="">{items.length ? `Select ${label.toLowerCase()}` : 'None yet'}</option>}
                    {missingCurrent ? <option value={value}>{value}</option> : null}
                    {items.map((item) => (
                        <option key={item.id} value={optionValue(item)}>
                            {item.name}
                        </option>
                    ))}
                    <option value={NEW_OPTION}>+ Add new…</option>
                </select>
            )}
            {message ? (
                <p id={`${id}-error`} className={fieldErrorClass}>
                    {message}
                </p>
            ) : null}
        </div>
    );
}

type JobFormProps = {
    mode: 'create' | 'edit';
    initialJob?: JobItem | null;
    onSuccess: (job: JobItem) => void;
};

export function JobForm({ mode, initialJob, onSuccess }: JobFormProps) {
    const isNew = mode === 'create';
    const [lookups, setLookups] = useState(EMPTY_LOOKUPS);
    const [lookupsReady, setLookupsReady] = useState(false);
    const [values, setValues] = useState<JobFormValues>(() => toValues(initialJob));
    const [questions, setQuestions] = useState<DraftQuestion[]>(() => initialDrafts(initialJob));
    const [savedQuestions, setSavedQuestions] = useState(
        () => new Map(initialDrafts(initialJob).map((draft) => [draft.key, questionSignature(draft)])),
    );
    const [baseline, setBaseline] = useState<string | null>(null);
    const [errors, setErrors] = useState<JobFormErrors>({});
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [questionBusyKey, setQuestionBusyKey] = useState<string | null>(null);
    const [drafting, setDrafting] = useState(false);
    const [removing, setRemoving] = useState<DraftQuestion | null>(null);
    const [savedJob, setSavedJob] = useState<JobItem | null>(null);
    const { today } = useCompanyClock();

    const snapshot = JSON.stringify(values);
    const dirty =
        (baseline !== null && baseline !== snapshot) ||
        questions.some((draft) => draft.question.trim() !== '' && savedQuestions.get(draft.key) !== questionSignature(draft));

    useUnsavedChangesGuard(dirty && !savedJob);

    useEffect(() => {
        if (lookupsReady) setBaseline((current) => current ?? snapshot);
    }, [lookupsReady, snapshot]);

    useEffect(() => {
        if (savedJob) onSuccess(savedJob);
    }, [savedJob, onSuccess]);

    useEffect(() => {
        let cancelled = false;
        async function loadLookups() {
            try {
                const lists = await Promise.all(LOOKUP_KINDS.map((kind) => listLookups(kind)));
                if (cancelled) return;
                const loaded = Object.fromEntries(LOOKUP_KINDS.map((kind, index) => [kind, lists[index]])) as Record<LookupKind, LookupItem[]>;
                setLookups(loaded);
                setValues((current) => ({
                    ...current,
                    salary_currency: current.salary_currency || loaded.currencies[0]?.name || 'BDT',
                    salary_period_id:
                        current.salary_period_id ||
                        String((loaded.salary_periods.find((period) => period.slug === 'yearly') ?? loaded.salary_periods[0])?.id ?? ''),
                }));
            } catch (err) {
                if (!cancelled && !(err instanceof ApiError)) toastError('Could not load your job options.');
            } finally {
                if (!cancelled) setLookupsReady(true);
            }
        }
        void loadLookups();
        return () => {
            cancelled = true;
        };
    }, []);

    function update<K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) {
        setValues((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
    }

    function updateQuestion(key: string, patch: Partial<DraftQuestion>) {
        setQuestions((current) => current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)));
        setErrors((current) => ({ ...current, [`question-${key}`]: undefined }));
    }

    const addLookup = (kind: LookupKind) => (item: LookupItem) =>
        setLookups((current) => ({ ...current, [kind]: [...current[kind], item].sort((a, b) => a.name.localeCompare(b.name)) }));

    async function saveJob(andPublish: boolean) {
        const found = validateJob(values, questions, isNew, today);
        setErrors(found);
        if (focusFirstError(found)) return;

        setSaving(true);
        setPublishing(andPublish);
        try {
            if (!isNew) await saveChangedQuestions();
            let job = isNew ? await createJob(toJobPayload(values, questions)) : await updateJob(initialJob!.id, toJobPayload(values));
            if (andPublish && job.status === 'draft') job = await publishJob(job.id);
            toastSuccess(andPublish ? 'Job published.' : isNew ? 'Draft saved.' : 'Changes saved.');
            setSavedJob(job);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not save the job. Please try again.');
        } finally {
            setSaving(false);
            setPublishing(false);
        }
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        void saveJob(false);
    }

    async function saveChangedQuestions() {
        for (const [index, draft] of questions.entries()) {
            if (!draft.question.trim() || savedQuestions.get(draft.key) === questionSignature(draft)) continue;
            const input = toQuestionInput(draft, index);
            const saved = draft.id ? await updateJobQuestion(initialJob!.id, draft.id, input) : await addJobQuestion(initialJob!.id, input);
            const next = draftFromQuestion(saved, draft.key);
            setQuestions((current) => current.map((item) => (item.key === draft.key ? next : item)));
            setSavedQuestions((current) => new Map(current).set(draft.key, questionSignature(next)));
        }
    }

    function removeQuestion(draft: DraftQuestion) {
        if (draft.id && initialJob) setRemoving(draft);
        else setQuestions((current) => current.filter((item) => item.key !== draft.key));
    }

    async function confirmRemove() {
        if (!removing?.id || !initialJob) return;
        setQuestionBusyKey(removing.key);
        try {
            await deleteJobQuestion(initialJob.id, removing.id);
            setQuestions((current) => current.filter((item) => item.key !== removing.key));
            toastSuccess('Question deleted.');
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not delete the question.');
        } finally {
            setQuestionBusyKey(null);
            setRemoving(null);
        }
    }

    async function writeWithAi() {
        const title = values.title.trim();
        if (!title) {
            setErrors((current) => ({ ...current, title: 'Add a job title first, then let the AI write the rest.' }));
            document.getElementById('title')?.focus();
            return;
        }

        setDrafting(true);
        try {
            const draft = await draftJob({
                title,
                job_type: lookups.job_types.find((item) => String(item.id) === values.job_type_id)?.name ?? null,
                location: lookups.locations.find((item) => String(item.id) === values.location_id)?.name ?? null,
                years_of_experience: values.years_of_experience === '' ? null : Number(values.years_of_experience),
            });

            const next = { ...values };
            const filled: string[] = [];
            (['description', 'requirements', 'responsibilities', 'benefits'] as const).forEach((key) => {
                if (draft[key] && isEmptyRichText(values[key])) {
                    next[key] = draft[key];
                    filled.push(key);
                }
            });
            if (draft.years_of_experience !== null && values.years_of_experience === '') {
                next.years_of_experience = String(draft.years_of_experience);
                filled.push('experience');
            }
            if (draft.vacancy !== null && (values.vacancy === '' || values.vacancy === '1')) {
                next.vacancy = String(draft.vacancy);
            }
            if (filled.length) setValues(next);

            const blank = questions.filter((item) => item.question.trim() !== '');
            if (blank.length === 0 && draft.questions.length > 0) {
                setQuestions(
                    draft.questions.map((item, index) => ({
                        key: `ai-${Date.now()}-${index}`,
                        question: item.question,
                        type: item.type,
                        optionsText: (item.options ?? []).join('\n'),
                        is_required: item.is_required,
                    })),
                );
                filled.push('questions');
            }

            toastSuccess(
                filled.length
                    ? 'The AI filled the empty fields. Read them through before you publish.'
                    : 'Nothing left to fill — clear a field to rewrite it.',
            );
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not write this job right now.');
            else setErrors((current) => ({ ...current, title: err.message }));
        } finally {
            setDrafting(false);
        }
    }

    function addDraftQuestion() {
        const key = `new-${Date.now()}`;
        setQuestions((current) => [...current, { key, question: '', type: 'text', optionsText: '', is_required: true }]);
        setTimeout(() => document.getElementById(`question-${key}`)?.focus());
    }

    if (!lookupsReady) return <JobFormSkeleton />;

    const lookupProps = (kind: LookupKind, key: keyof JobFormValues) => ({
        kind,
        items: lookups[kind],
        value: String(values[key]),
        error: errors[key],
        onChange: (value: string) => update(key, value as never),
        onCreated: addLookup(kind),
    });

    const inputProps = (key: keyof JobFormValues) => ({
        id: key,
        value: String(values[key]),
        onChange: (e: { target: { value: string } }) => update(key, e.target.value as never),
        'aria-invalid': errors[key] ? true : undefined,
        'aria-describedby': errors[key] ? `${key}-error` : undefined,
        className: fieldClass,
    });

    return (
        <>
            <form onSubmit={onSubmit} noValidate className="space-y-4">
                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
                    <SettingsSection title="The role">
                        <div className="space-y-4">
                            <FormField
                                id="title"
                                label="Job title"
                                error={errors.title}
                                hint="Write the title, then let the AI draft the description, requirements, responsibilities and screening questions."
                            >
                                <input {...inputProps('title')} placeholder="e.g. Senior Backend Engineer (Laravel)" />
                            </FormField>

                            <SubmitButton
                                type="button"
                                processing={drafting}
                                processingLabel="Writing…"
                                disabled={drafting}
                                onClick={() => void writeWithAi()}
                                className={cn(secondaryButtonClass, 'w-full sm:w-auto')}
                            >
                                Write with AI
                            </SubmitButton>

                            <RichTextField
                                id="description"
                                label="Description"
                                value={values.description}
                                onChange={(value) => update('description', value)}
                                placeholder="Describe the role, team, and what success looks like."
                                error={errors.description}
                                minHeightClass="min-h-[192px]"
                            />
                            <RichTextField
                                id="requirements"
                                label="Requirements"
                                value={values.requirements}
                                onChange={(value) => update('requirements', value)}
                                placeholder="Skills, experience, tools…"
                                hint="Used for AI match scores. List the must-have skills and experience."
                                minHeightClass="min-h-[168px]"
                            />
                            <RichTextField
                                id="responsibilities"
                                label="Responsibilities"
                                value={values.responsibilities}
                                onChange={(value) => update('responsibilities', value)}
                                placeholder="Day-to-day ownership…"
                                minHeightClass="min-h-[168px]"
                            />
                            <RichTextField
                                id="benefits"
                                label="Benefits"
                                value={values.benefits}
                                onChange={(value) => update('benefits', value)}
                                placeholder="Compensation extras, culture perks…"
                                minHeightClass="min-h-[144px]"
                            />
                        </div>
                    </SettingsSection>

                    <div className="space-y-4 xl:col-start-2 xl:row-span-2 xl:row-start-1">
                        <SettingsSection title="Details">
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                                <LookupSelect id="job_type_id" label="Job type" {...lookupProps('job_types', 'job_type_id')} />
                                <LookupSelect id="location_id" label="Location" {...lookupProps('locations', 'location_id')} />
                                <LookupSelect id="education_label_id" label="Education" {...lookupProps('education', 'education_label_id')} />
                                <FormField id="years_of_experience" label="Years of experience" error={errors.years_of_experience}>
                                    <input
                                        {...inputProps('years_of_experience')}
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        max={100}
                                        step={1}
                                        placeholder="e.g. 3"
                                    />
                                </FormField>
                            </div>
                        </SettingsSection>

                        <SettingsSection title="Compensation & hiring">
                            <div className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField id="salary_min" label="Salary min" error={errors.salary_min}>
                                        <input {...inputProps('salary_min')} type="number" inputMode="numeric" min={0} placeholder="50000" />
                                    </FormField>
                                    <FormField id="salary_max" label="Salary max" error={errors.salary_max}>
                                        <input {...inputProps('salary_max')} type="number" inputMode="numeric" min={0} placeholder="90000" />
                                    </FormField>
                                    <LookupSelect id="salary_currency" label="Currency" byName {...lookupProps('currencies', 'salary_currency')} />
                                    <LookupSelect id="salary_period_id" label="Pay period" {...lookupProps('salary_periods', 'salary_period_id')} />
                                    <FormField id="vacancy" label="Vacancies" error={errors.vacancy}>
                                        <input {...inputProps('vacancy')} type="number" inputMode="numeric" min={1} step={1} />
                                    </FormField>
                                    <FormField id="deadline" label="Application deadline" error={errors.deadline} hint="Optional">
                                        <input {...inputProps('deadline')} type="date" min={isNew ? today : undefined} />
                                    </FormField>
                                </div>
                                <CheckboxField
                                    checked={values.is_salary_visible}
                                    onChange={(value) => update('is_salary_visible', value)}
                                    label="Show salary on the job board"
                                    hint="Candidates see the range on your careers page."
                                />
                                <CheckboxField
                                    checked={values.is_salary_negotiable}
                                    onChange={(value) => update('is_salary_negotiable', value)}
                                    label="Salary is negotiable"
                                />
                            </div>
                        </SettingsSection>
                    </div>

                    <SettingsSection title="AI screening" subtitle="Let the AI sort applicants for this job">
                        <div className="space-y-4">
                            <CheckboxField
                                label="Shortlist applicants automatically"
                                hint="About 10 minutes after someone applies, the AI scores them and shortlists anyone at or above your score. You can still change any decision."
                                checked={values.auto_screen}
                                onChange={(checked) => update('auto_screen', checked)}
                            />

                            {values.auto_screen ? (
                                <div className="border-hj-border bg-hj-elevated space-y-4 border p-4">
                                    <FormField
                                        id="auto_screen_min_score"
                                        label="Minimum score to shortlist"
                                        error={errors.auto_screen_min_score}
                                        hint="Out of 100. Around 70 is a good starting point."
                                    >
                                        <input
                                            {...inputProps('auto_screen_min_score')}
                                            type="number"
                                            inputMode="numeric"
                                            min={1}
                                            max={100}
                                            step={1}
                                            className={cn(fieldClass, 'max-w-[10rem]')}
                                        />
                                    </FormField>

                                    <CheckboxField
                                        label="Reject applicants below the score"
                                        hint="Leave this off to let low scores wait for you. When it is on, the candidate gets the rejection email straight away."
                                        checked={values.auto_reject}
                                        onChange={(checked) => update('auto_reject', checked)}
                                    />

                                    <p className={fieldHintClass}>
                                        Candidates are emailed the matching template, so keep your shortlist and rejection emails up to date in Mail
                                        templates.
                                    </p>
                                </div>
                            ) : null}
                        </div>
                    </SettingsSection>

                    <SettingsSection title="Screening questions" subtitle="Asked when candidates apply">
                        <div className="space-y-4">
                            {questions.length === 0 ? <p className="text-hj-muted m-0 text-[14px]">No screening questions yet.</p> : null}

                            {questions.map((draft, index) => {
                                const busy = questionBusyKey === draft.key;
                                const questionId = `question-${draft.key}`;
                                return (
                                    <div key={draft.key} className="border-hj-border bg-hj-elevated space-y-3 border p-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <p className="text-hj-text m-0 text-[14px] font-medium">Question {index + 1}</p>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => removeQuestion(draft)}
                                                className="text-hj-danger min-h-11 hover:underline"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                        <FormField id={questionId} label="Question" error={errors[questionId]}>
                                            <input
                                                id={questionId}
                                                value={draft.question}
                                                onChange={(e) => updateQuestion(draft.key, { question: e.target.value })}
                                                aria-invalid={errors[questionId] ? true : undefined}
                                                aria-describedby={errors[questionId] ? `${questionId}-error` : undefined}
                                                className={fieldClass}
                                                placeholder="e.g. How many years of Laravel experience do you have?"
                                            />
                                        </FormField>
                                        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2">
                                            <FormField id={`${questionId}-type`} label="Answer type">
                                                <select
                                                    id={`${questionId}-type`}
                                                    value={draft.type}
                                                    onChange={(e) => updateQuestion(draft.key, { type: e.target.value as JobQuestionType })}
                                                    className={fieldClass}
                                                >
                                                    {QUESTION_TYPES.map((type) => (
                                                        <option key={type.value} value={type.value}>
                                                            {type.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </FormField>
                                            <CheckboxField
                                                checked={draft.is_required}
                                                onChange={(value) => updateQuestion(draft.key, { is_required: value })}
                                                label="Required answer"
                                            />
                                        </div>
                                        {needsOptions(draft.type) ? (
                                            <FormField id={`${questionId}-options`} label="Options" hint="One per line, at least 2.">
                                                <textarea
                                                    id={`${questionId}-options`}
                                                    rows={3}
                                                    value={draft.optionsText}
                                                    onChange={(e) => updateQuestion(draft.key, { optionsText: e.target.value })}
                                                    className={textareaClass}
                                                    placeholder={'Option A\nOption B\nOption C'}
                                                />
                                            </FormField>
                                        ) : null}
                                    </div>
                                );
                            })}

                            <button type="button" onClick={addDraftQuestion} className={secondaryButtonClass}>
                                + Add question
                            </button>
                        </div>
                    </SettingsSection>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Link href={route('jobs.index')} className={cn(inlineLinkClass, 'py-3')}>
                        ← Back to jobs
                    </Link>
                    <div className="flex w-full gap-2.5 sm:w-auto">
                        <SubmitButton
                            processing={saving && !publishing}
                            processingLabel="Saving…"
                            disabled={saving}
                            className={cn(secondaryButtonClass, 'flex-1 sm:flex-none')}
                        >
                            {isNew ? 'Save as draft' : 'Save changes'}
                        </SubmitButton>
                        {isNew || initialJob?.status === 'draft' ? (
                            <SubmitButton
                                type="button"
                                processing={publishing}
                                processingLabel="Publishing…"
                                disabled={saving}
                                onClick={() => void saveJob(true)}
                                className={cn(submitButtonClass, 'h-11 flex-1 sm:h-11 sm:w-auto sm:flex-none')}
                            >
                                Save & publish
                            </SubmitButton>
                        ) : null}
                    </div>
                </div>
                {Object.values(errors).some(Boolean) ? <p className={cn(fieldErrorClass, 'text-right')}>Some fields need attention above.</p> : null}
                <p className={cn(fieldHintClass, 'sm:text-right')}>Publishing puts the job on your careers page right away.</p>
            </form>
            <ConfirmDialog
                open={Boolean(removing)}
                title="Delete this question?"
                description={`"${removing?.question ?? ''}" is removed from the job. Candidates who already answered keep their answer, shown without the question.`}
                confirmLabel="Delete"
                danger
                busy={questionBusyKey !== null}
                onConfirm={() => void confirmRemove()}
                onCancel={() => setRemoving(null)}
            />
        </>
    );
}
