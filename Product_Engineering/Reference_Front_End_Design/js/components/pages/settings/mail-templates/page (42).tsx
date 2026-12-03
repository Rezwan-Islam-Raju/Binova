import { AppShell } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { SettingsSection } from '@/components/settings-nav';
import { MailTemplatesSkeleton } from '@/components/skeleton';
import {
    CheckboxField,
    FormField,
    SubmitButton,
    fieldClass,
    inlineLinkClass,
    secondaryButtonClass,
    submitButtonClass,
    textareaClass,
} from '@/components/ui';
import { useModalA11y } from '@/config/useModalA11y';
import { ApiError } from '@/lib/api-client';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { getMailSettings } from '../mail/api';
import { MAIL_TEMPLATE_TYPES, createMailTemplate, deleteMailTemplate, listMailTemplates, updateMailTemplate } from './api';
import type { MailTemplate, MailTemplateForm, MailTemplateFormErrors, MailTemplateTypeOption } from './types';
import { BODY_MAX, validateTemplate } from './validation';

const toForm = (type: MailTemplateTypeOption, template: MailTemplate | null): MailTemplateForm =>
    template
        ? { subject: template.subject, body: template.body, is_active: template.is_active }
        : { subject: type.subject, body: type.body, is_active: true };

export default function MailTemplatesPage() {
    const { auth } = usePage<SharedData>().props;
    const hasCompany = Boolean(auth.user?.company_id);

    const [templates, setTemplates] = useState<MailTemplate[]>([]);
    const [mailOn, setMailOn] = useState(true);
    const [loading, setLoading] = useState(hasCompany);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [editing, setEditing] = useState<{ type: MailTemplateTypeOption; template: MailTemplate | null } | null>(null);
    const [form, setForm] = useState<MailTemplateForm>(() => toForm(MAIL_TEMPLATE_TYPES[0], null));
    const [errors, setErrors] = useState<MailTemplateFormErrors>({});
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<MailTemplate | null>(null);
    const [deleting, setDeleting] = useState(false);
    const bodyRef = useRef<HTMLTextAreaElement>(null);

    const byType = new Map(templates.map((template) => [template.type, template]));
    const activeCount = templates.filter((template) => template.is_active).length;
    const dirty = editing ? JSON.stringify(form) !== JSON.stringify(toForm(editing.type, editing.template)) : false;

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const [list, settings] = await Promise.all([listMailTemplates(), getMailSettings()]);
            setTemplates(list);
            setMailOn(Boolean(settings?.is_enabled));
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load email templates.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (hasCompany) void load();
    }, [hasCompany, load]);

    const closeEditor = useCallback(() => {
        if (saving || (dirty && !window.confirm('Discard your changes to this template?'))) return;
        setEditing(null);
    }, [saving, dirty]);

    useModalA11y(Boolean(editing), closeEditor, { busy: saving || Boolean(deleteTarget) });

    function openEditor(type: MailTemplateTypeOption, template: MailTemplate | null) {
        setEditing({ type, template });
        setForm(toForm(type, template));
        setErrors({});
    }

    function update<K extends keyof MailTemplateForm>(key: K, value: MailTemplateForm[K]) {
        setForm((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
    }

    function insertPlaceholder(placeholder: string) {
        const field = bodyRef.current;
        const start = field?.selectionStart ?? form.body.length;
        const end = field?.selectionEnd ?? start;
        update('body', form.body.slice(0, start) + placeholder + form.body.slice(end));
        requestAnimationFrame(() => {
            field?.focus();
            field?.setSelectionRange(start + placeholder.length, start + placeholder.length);
        });
    }

    async function onSave(e: FormEvent) {
        e.preventDefault();
        if (!editing) return;

        const found = validateTemplate(form, editing.type.placeholders);
        const firstInvalid = Object.keys(found)[0];
        if (firstInvalid) {
            setErrors(found);
            document.getElementById(`template-${firstInvalid}`)?.focus();
            toastError('Please fix the highlighted fields.');
            return;
        }

        setSaving(true);
        try {
            const saved = editing.template ? await updateMailTemplate(editing.template.id, form) : await createMailTemplate(editing.type.value, form);
            setTemplates((current) => [...current.filter((template) => template.type !== saved.type), saved]);
            setEditing(null);
            toastSuccess(`"${editing.type.label}" template saved.`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not save the template.');
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;

        setDeleting(true);
        try {
            await deleteMailTemplate(deleteTarget.id);
            setTemplates((current) => current.filter((template) => template.id !== deleteTarget.id));
            setEditing(null);
            toastSuccess('Template deleted.');
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not delete the template.');
        } finally {
            setDeleting(false);
            setDeleteTarget(null);
        }
    }

    return (
        <AppShell title="Email templates" subtitle="The emails candidates get at each hiring stage">
            {!hasCompany ? (
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Email templates belong to your company profile.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            ) : loading ? (
                <MailTemplatesSkeleton />
            ) : loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">We couldn&apos;t load your email templates.</p>
                    <p className="m-0 mt-1">{loadError}</p>
                    <button type="button" onClick={() => void load()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Try again
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {!mailOn ? (
                        <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-3 text-[14px]">
                            <p className="m-0 font-medium">Candidate emails are off</p>
                            <p className="text-hj-muted m-0 mt-1">These templates won&apos;t be sent until you choose how to send email and save.</p>
                            <Link href={route('settings.mail')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                                Go to mail settings →
                            </Link>
                        </div>
                    ) : null}
                    <SettingsSection title="Email templates" subtitle={`${activeCount} of ${MAIL_TEMPLATE_TYPES.length} active`}>
                        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2 2xl:grid-cols-3">
                            {MAIL_TEMPLATE_TYPES.map((type) => {
                                const template = byType.get(type.value);
                                return (
                                    <li key={type.value} className="min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => openEditor(type, template ?? null)}
                                            className="border-hj-border hover:border-hj-border-strong hover:bg-hj-elevated focus-visible:ring-hj-brand flex h-full w-full items-start gap-4 border p-4 text-left transition outline-none focus-visible:ring-2"
                                        >
                                            <span className="min-w-0 flex-1 font-sans tracking-normal normal-case">
                                                <span className="text-hj-text flex flex-wrap items-center gap-2 text-[15px] font-medium">
                                                    {type.label}
                                                    {template ? (
                                                        <span
                                                            className={cn(
                                                                'border px-2 py-0.5 font-mono text-[11px] font-normal tracking-[0.06em] uppercase',
                                                                template.is_active
                                                                    ? 'border-hj-success-border bg-hj-success-bg text-hj-success'
                                                                    : 'border-hj-border text-hj-muted',
                                                            )}
                                                        >
                                                            {template.is_active ? 'Active' : 'Off'}
                                                        </span>
                                                    ) : null}
                                                </span>
                                                <span className="text-hj-muted mt-1 block text-[13px]">{type.hint}</span>
                                                {template ? (
                                                    <span className="text-hj-text mt-1 block truncate text-[13px]">Subject: {template.subject}</span>
                                                ) : null}
                                            </span>
                                            <span className="text-hj-text decoration-hj-brand shrink-0 py-1 underline decoration-2 underline-offset-4">
                                                {template ? 'Edit' : 'Set up'}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </SettingsSection>
                </div>
            )}

            {editing ? (
                <div
                    className="bg-hj-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeEditor();
                    }}
                >
                    <form
                        onSubmit={onSave}
                        noValidate
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="template-dialog-title"
                        className="border-hj-border bg-hj-card flex max-h-full w-full max-w-3xl flex-col border"
                    >
                        <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
                            <div className="flex items-center justify-between gap-3">
                                <h3 id="template-dialog-title" className="font-display text-hj-text text-xl font-semibold tracking-tight">
                                    {editing.type.label}
                                </h3>
                                {editing.template ? (
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(editing.template)}
                                        className="text-hj-danger min-h-11 shrink-0 hover:underline"
                                    >
                                        Delete
                                    </button>
                                ) : null}
                            </div>
                            <p className="text-hj-muted m-0 mt-1 text-[13px]">
                                {editing.type.hint}
                                {editing.template ? null : ' We added suggested text. Edit it to match your company.'}
                            </p>

                            <div className="mt-5 space-y-4">
                                <FormField id="template-subject" label="Subject" error={errors.subject}>
                                    <input
                                        id="template-subject"
                                        value={form.subject}
                                        onChange={(e) => update('subject', e.target.value)}
                                        aria-invalid={errors.subject ? true : undefined}
                                        aria-describedby={errors.subject ? 'template-subject-error' : undefined}
                                        placeholder="We received your application for {{job_title}}"
                                        autoFocus
                                        className={fieldClass}
                                    />
                                </FormField>
                                <FormField
                                    id="template-body"
                                    label="Message"
                                    error={errors.body}
                                    hint={
                                        <>
                                            Click to add to the message:{' '}
                                            {editing.type.placeholders.map((placeholder) => (
                                                <button
                                                    key={placeholder}
                                                    type="button"
                                                    onClick={() => insertPlaceholder(placeholder)}
                                                    className="border-hj-border text-hj-text hover:border-hj-brand mt-1.5 mr-1.5 inline-flex min-h-9 items-center border px-2 transition"
                                                >
                                                    <span className="text-[12px] tracking-normal normal-case">{placeholder}</span>
                                                </button>
                                            ))}
                                        </>
                                    }
                                >
                                    <textarea
                                        ref={bodyRef}
                                        id="template-body"
                                        maxLength={BODY_MAX}
                                        value={form.body}
                                        onChange={(e) => update('body', e.target.value)}
                                        aria-invalid={errors.body ? true : undefined}
                                        aria-describedby={errors.body ? 'template-body-error' : undefined}
                                        className={cn(textareaClass, 'h-[min(21rem,40dvh)]')}
                                    />
                                </FormField>
                                <CheckboxField
                                    checked={form.is_active}
                                    onChange={(value) => update('is_active', value)}
                                    label="Active"
                                    hint="When off, this email is not sent."
                                />
                            </div>
                        </div>

                        <div className="border-hj-border flex gap-2.5 border-t p-4 sm:justify-end sm:px-6">
                            <button type="button" onClick={closeEditor} disabled={saving} className={cn(secondaryButtonClass, 'flex-1 sm:flex-none')}>
                                Cancel
                            </button>
                            <SubmitButton
                                processing={saving}
                                processingLabel="Saving…"
                                className={cn(submitButtonClass, 'h-11 flex-1 sm:h-11 sm:w-auto sm:flex-none')}
                            >
                                Save template
                            </SubmitButton>
                        </div>
                    </form>
                </div>
            ) : null}

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete this template?"
                description={
                    deleteTarget
                        ? `Candidates won't get the "${MAIL_TEMPLATE_TYPES.find((type) => type.value === deleteTarget.type)?.label}" email until you set it up again.`
                        : ''
                }
                confirmLabel="Delete"
                danger
                busy={deleting}
                onConfirm={() => void confirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppShell>
    );
}
