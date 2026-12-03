import { AppShell, AvatarBubble } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { SettingsSection } from '@/components/settings-nav';
import {
    FormField,
    Skeleton,
    SubmitButton,
    fieldClass,
    fieldErrorClass,
    fieldHintClass,
    inlineLinkClass,
    secondaryButtonClass,
    submitButtonClass,
} from '@/components/ui';
import { useFilePreview } from '@/config/useFilePreview';
import { ApiError } from '@/lib/api-client';
import { formatDateTime, plural } from '@/lib/format';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { listTeam } from '@/pages/team/api';
import type { TeamMember } from '@/pages/team/types';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { createInterviewer, deleteInterviewer, listInterviewers, updateInterviewer } from './api';
import type { Interviewer, InterviewerForm, InterviewerFormErrors } from './types';
import { validateInterviewer, validatePhoto } from './validation';

type TextField = 'name' | 'email' | 'phone' | 'designation';

const EMPTY_FORM: InterviewerForm = {
    name: '',
    email: '',
    phone: '',
    designation: '',
    avatar: null,
    avatarUrl: null,
    removeAvatar: false,
};

const toForm = (item: Interviewer): InterviewerForm => ({
    ...EMPTY_FORM,
    name: item.name,
    email: item.email,
    phone: item.phone ?? '',
    designation: item.designation ?? '',
    avatarUrl: item.avatar ?? null,
});

const sortByName = (list: Interviewer[]) => [...list].sort((a, b) => a.name.localeCompare(b.name));

function focusFirstInvalid(prefix: string, errors: InterviewerFormErrors) {
    const first = Object.keys(errors)[0];
    if (!first) return false;
    document.getElementById(`${prefix}-${first}`)?.focus();
    toastError('Please fix the highlighted fields.');
    return true;
}

function deleteMessage(item: Interviewer) {
    const count = item.upcoming_interviews_count;
    if (!count) return `${item.name} won't be available when you schedule interviews.`;
    const base = `${item.name} is on ${plural(count, 'upcoming interview')} and will be removed from ${count === 1 ? 'it' : 'them'}.`;
    if (!item.solo_interviews.length) return `${base} Other interviewers are still assigned.`;
    const list = item.solo_interviews
        .map((interview) => `${interview.candidate ?? 'a candidate'} (${formatDateTime(interview.scheduled_at)})`)
        .join(', ');
    return `${base} These would be left with no interviewer: ${list}. Assign someone else afterwards.`;
}

function InterviewerFields({
    prefix,
    form,
    errors,
    onChange,
}: {
    prefix: string;
    form: InterviewerForm;
    errors: InterviewerFormErrors;
    onChange: (patch: Partial<InterviewerForm>, field: keyof InterviewerFormErrors, error?: string) => void;
}) {
    const preview = useFilePreview(form.avatar);
    const photo = preview ?? (form.removeAvatar ? null : form.avatarUrl);

    const field = (key: TextField) => ({
        id: `${prefix}-${key}`,
        value: form[key],
        className: fieldClass,
        'aria-invalid': errors[key] ? true : undefined,
        'aria-describedby': errors[key] ? `${prefix}-${key}-error` : undefined,
        onChange: (e: ChangeEvent<HTMLInputElement>) => onChange({ [key]: e.target.value }, key),
    });

    function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        const error = validatePhoto(file);
        onChange(error ? {} : { avatar: file, removeAvatar: false }, 'avatar', error);
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            <div className="col-span-full flex items-center gap-4">
                <AvatarBubble name={form.name.trim() || 'Interviewer'} avatar={photo} className="size-14 text-[14px]" />
                <div className="min-w-0">
                    <div className="flex flex-wrap gap-x-5">
                        <label className={cn(inlineLinkClass, 'focus-within:ring-hj-brand cursor-pointer py-3 focus-within:ring-2')}>
                            {photo ? 'Change photo' : 'Add photo'}
                            <input
                                id={`${prefix}-avatar`}
                                type="file"
                                accept="image/jpeg,image/png,image/gif,image/webp"
                                className="sr-only"
                                onChange={pickPhoto}
                            />
                        </label>
                        {photo ? (
                            <button
                                type="button"
                                onClick={() => onChange({ avatar: null, removeAvatar: true }, 'avatar')}
                                className={cn(inlineLinkClass, 'py-3')}
                            >
                                Remove
                            </button>
                        ) : null}
                    </div>
                    <p className={errors.avatar ? fieldErrorClass : fieldHintClass}>{errors.avatar ?? 'Optional · JPG, PNG or WebP · max 2 MB'}</p>
                </div>
            </div>
            <FormField id={`${prefix}-name`} label="Name" error={errors.name}>
                <input {...field('name')} placeholder="Full name" autoComplete="off" />
            </FormField>
            <FormField id={`${prefix}-email`} label="Email" error={errors.email}>
                <input {...field('email')} type="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="name@company.com" />
            </FormField>
            <FormField id={`${prefix}-phone`} label="Phone" error={errors.phone} hint="Optional">
                <input {...field('phone')} type="tel" inputMode="tel" placeholder="+880 1712 345678" />
            </FormField>
            <FormField id={`${prefix}-designation`} label="Designation" error={errors.designation} hint="Optional">
                <input {...field('designation')} placeholder="e.g. Engineering Lead" />
            </FormField>
        </div>
    );
}

export default function InterviewersSettingsPage() {
    const { auth } = usePage<SharedData>().props;
    const hasCompany = Boolean(auth.user?.company_id);

    const [items, setItems] = useState<Interviewer[]>([]);
    const [loading, setLoading] = useState(hasCompany);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [form, setForm] = useState<InterviewerForm>(EMPTY_FORM);
    const [errors, setErrors] = useState<InterviewerFormErrors>({});
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<{ id: number; form: InterviewerForm; errors: InterviewerFormErrors } | null>(null);
    const [savingEdit, setSavingEdit] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Interviewer | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [team, setTeam] = useState<TeamMember[]>([]);

    const known = new Set(items.map((item) => item.email.toLowerCase()));
    const suggestions = team.filter((member) => !known.has(member.email.toLowerCase()));

    useEffect(() => {
        if (hasCompany) listTeam().then(setTeam, () => setTeam([]));
    }, [hasCompany]);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            setItems(await listInterviewers());
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load interviewers.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (hasCompany) void load();
    }, [hasCompany, load]);

    async function onAdd(e: FormEvent) {
        e.preventDefault();
        const found = validateInterviewer(form);
        setErrors(found);
        if (focusFirstInvalid('add', found)) return;

        setAdding(true);
        try {
            const created = await createInterviewer(form);
            setItems((current) => sortByName([...current, created]));
            setForm(EMPTY_FORM);
            toastSuccess(`${created.name} added.`);
            document.getElementById('add-name')?.focus();
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not add the interviewer.');
        } finally {
            setAdding(false);
        }
    }

    async function onSaveEdit(e: FormEvent) {
        e.preventDefault();
        if (!editing) return;
        const found = validateInterviewer(editing.form);
        setEditing({ ...editing, errors: found });
        if (focusFirstInvalid(`edit-${editing.id}`, found)) return;

        setSavingEdit(true);
        try {
            const updated = await updateInterviewer(editing.id, editing.form);
            setItems((current) => sortByName(current.map((item) => (item.id === updated.id ? updated : item))));
            setEditing(null);
            toastSuccess(`${updated.name} updated.`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not save the changes.');
        } finally {
            setSavingEdit(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;

        setDeleting(true);
        try {
            await deleteInterviewer(deleteTarget.id);
            setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
            setEditing(null);
            toastSuccess(`${deleteTarget.name} deleted.`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not delete the interviewer.');
        } finally {
            setDeleting(false);
            setDeleteTarget(null);
        }
    }

    if (!hasCompany) {
        return (
            <AppShell title="Interviewers" subtitle="People you can put on an interview panel">
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Interviewers belong to your company profile.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell title="Interviewers" subtitle="People you can put on an interview panel">
            <div className="space-y-4">
                <SettingsSection title="Add interviewer" subtitle="People you can assign when scheduling interviews">
                    <form onSubmit={onAdd} noValidate>
                        {suggestions.length ? (
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <span className="text-hj-muted text-[14px]">From your team:</span>
                                {suggestions.map((member) => (
                                    <button
                                        key={member.id}
                                        type="button"
                                        onClick={() => {
                                            setForm({ ...EMPTY_FORM, name: member.name, email: member.email, phone: member.phone ?? '' });
                                            setErrors({});
                                        }}
                                        className={cn(secondaryButtonClass, 'h-9 px-3')}
                                    >
                                        <span className="font-sans text-[14px] tracking-normal normal-case">+ {member.name}</span>
                                    </button>
                                ))}
                            </div>
                        ) : null}
                        <InterviewerFields
                            prefix="add"
                            form={form}
                            errors={errors}
                            onChange={(patch, key, error) => {
                                setForm((current) => ({ ...current, ...patch }));
                                setErrors((current) => ({ ...current, [key]: error }));
                            }}
                        />
                        <div className="mt-5 flex sm:justify-end">
                            <SubmitButton processing={adding} processingLabel="Adding…" className={cn(submitButtonClass, 'sm:h-11 sm:w-auto')}>
                                Add interviewer
                            </SubmitButton>
                        </div>
                    </form>
                </SettingsSection>

                <SettingsSection title="Interviewers" subtitle={loading ? undefined : plural(items.length, 'interviewer')}>
                    {loading ? (
                        <div aria-busy="true" className="grid gap-3 xl:grid-cols-2">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <Skeleton key={i} className="h-20" />
                            ))}
                        </div>
                    ) : loadError ? (
                        <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                            <p className="m-0">{loadError}</p>
                            <button type="button" onClick={() => void load()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                                Try again
                            </button>
                        </div>
                    ) : items.length === 0 ? (
                        <p className="text-hj-muted m-0 text-[14px]">No interviewers yet. Add the people who run your interviews above.</p>
                    ) : (
                        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 xl:grid-cols-2">
                            {items.map((item) =>
                                editing?.id === item.id ? (
                                    <li key={item.id} className="border-hj-border-strong col-span-full border p-4">
                                        <div className="mb-4 flex items-center justify-between gap-3">
                                            <p className="text-hj-text m-0 min-w-0 truncate text-[15px] font-medium">Edit {item.name}</p>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(item)}
                                                className="text-hj-danger min-h-11 shrink-0 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                        <form onSubmit={onSaveEdit} noValidate>
                                            <InterviewerFields
                                                prefix={`edit-${item.id}`}
                                                form={editing.form}
                                                errors={editing.errors}
                                                onChange={(patch, key, error) =>
                                                    setEditing((current) =>
                                                        current
                                                            ? {
                                                                  ...current,
                                                                  form: { ...current.form, ...patch },
                                                                  errors: { ...current.errors, [key]: error },
                                                              }
                                                            : current,
                                                    )
                                                }
                                            />
                                            <div className="mt-5 flex gap-2.5 sm:justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditing(null)}
                                                    disabled={savingEdit}
                                                    className={cn(secondaryButtonClass, 'flex-1 sm:flex-none')}
                                                >
                                                    Cancel
                                                </button>
                                                <SubmitButton
                                                    processing={savingEdit}
                                                    processingLabel="Saving…"
                                                    className={cn(submitButtonClass, 'h-11 flex-1 sm:h-11 sm:w-auto sm:flex-none')}
                                                >
                                                    Save changes
                                                </SubmitButton>
                                            </div>
                                        </form>
                                    </li>
                                ) : (
                                    <li key={item.id} className="min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => setEditing({ id: item.id, form: toForm(item), errors: {} })}
                                            className="border-hj-border hover:border-hj-border-strong hover:bg-hj-elevated focus-visible:ring-hj-brand flex h-full w-full items-start gap-3 border p-4 text-left transition outline-none focus-visible:ring-2"
                                        >
                                            <AvatarBubble name={item.name} avatar={item.avatar} className="size-10 text-[12px]" />
                                            <span className="min-w-0 flex-1 font-sans text-[13px] tracking-normal normal-case">
                                                <span className="text-hj-text block text-[15px] font-medium">{item.name}</span>
                                                <span className="text-hj-muted mt-0.5 block [overflow-wrap:anywhere]">
                                                    {[item.email, item.phone?.replace(/ /g, '\u00a0'), item.designation].filter(Boolean).join(' · ')}
                                                </span>
                                                {item.upcoming_interviews_count ? (
                                                    <span className="text-hj-text mt-1 block">
                                                        {plural(item.upcoming_interviews_count, 'upcoming interview')}
                                                    </span>
                                                ) : null}
                                            </span>
                                            <span className="text-hj-text decoration-hj-brand shrink-0 py-1 underline decoration-2 underline-offset-4">
                                                Edit
                                            </span>
                                        </button>
                                    </li>
                                ),
                            )}
                        </ul>
                    )}
                </SettingsSection>
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title={
                    deleteTarget?.upcoming_interviews_count
                        ? `Remove ${deleteTarget.name} from ${plural(deleteTarget.upcoming_interviews_count, 'upcoming interview')}?`
                        : `Delete ${deleteTarget?.name ?? ''}?`
                }
                description={deleteTarget ? deleteMessage(deleteTarget) : ''}
                confirmLabel={deleteTarget?.upcoming_interviews_count ? 'Delete anyway' : 'Delete'}
                danger
                busy={deleting}
                onConfirm={() => void confirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppShell>
    );
}
