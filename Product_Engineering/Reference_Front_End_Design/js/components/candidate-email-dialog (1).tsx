import { FormDialog, fieldClass, fieldLabelClass, textareaClass } from '@/components/ui';
import { ApiError, firstFieldError } from '@/lib/api-client';
import { plural, statusLabel } from '@/lib/format';
import { toastSuccess } from '@/lib/toast';
import type { ApplicationItem } from '@/pages/applications/types';
import { MAIL_TEMPLATE_TYPES, listMailTemplates, templateTypeLabel } from '@/pages/settings/mail-templates/api';
import type { MailTemplate, MailTemplateType } from '@/pages/settings/mail-templates/types';
import { sendBulkCandidateEmail, sendCandidateEmail } from '@/pages/settings/mail/api';
import { useState, type FormEvent } from 'react';

const REJECT_EMAIL: Record<string, MailTemplateType> = {
    received: 'reject_from_short_list',
    shortlisted: 'reject_from_short_list',
    interview: 'reject_after_interview',
    selected: 'reject_from_selection',
};
const ACTION_EMAIL: Record<string, MailTemplateType> = { shortlist: 'shortlisted', select: 'final_selection_round', hire: 'confirm_hire' };
const ACTION_STATUS: Record<string, string> = { shortlist: 'shortlisted', select: 'selected', hire: 'hired', reject: 'rejected' };
const PROMPT_TITLE: Partial<Record<MailTemplateType, string>> = {
    shortlisted: 'Tell them they are shortlisted?',
    final_selection_round: 'Send the selection email?',
    confirm_hire: 'Send the offer email?',
};
const BLANK = { subject: 'Regarding your application — {{job_title}}', body: 'Dear {{candidate_name}},\n\n\n\nBest regards' };

export type CandidateEmailDraft = {
    application: ApplicationItem;
    templates: MailTemplate[];
    templateId: string;
    type?: MailTemplateType;
    subject: string;
    body: string;
    prompt?: { title: string; intro: string };
};

function fill(text: string, application: ApplicationItem) {
    return text
        .replaceAll('{{candidate_name}}', application.name)
        .replaceAll('{{job_title}}', application.job?.title || 'the role')
        .replaceAll('{{company_name}}', application.job?.company_name || '')
        .replace(/\{\{(scheduled_at|interview_type|meeting_link|location|interviewers)\}\}/g, '');
}

export async function prepareCandidateEmail(
    application: ApplicationItem,
    change?: { action: string; from: string },
): Promise<CandidateEmailDraft | null> {
    const type = change ? (change.action === 'reject' ? REJECT_EMAIL[change.from] : ACTION_EMAIL[change.action]) : undefined;
    if (change && !type) return null;

    const all = await listMailTemplates().catch(() => [] as MailTemplate[]);
    const template = type ? all.find((item) => item.type === type) : undefined;
    if (template?.is_active === false) return null;

    const draft = template ?? MAIL_TEMPLATE_TYPES.find((option) => option.value === type) ?? BLANK;

    return {
        application,
        templates: all.filter((item) => item.is_active !== false),
        templateId: template ? String(template.id) : 'blank',
        type,
        subject: fill(draft.subject, application),
        body: fill(draft.body, application),
        prompt:
            change && type
                ? {
                      title: PROMPT_TITLE[type] ?? 'Send the rejection email?',
                      intro: `${application.name} moved to ${statusLabel(ACTION_STATUS[change.action])}. Review this email and send it, or skip it.`,
                  }
                : undefined,
    };
}

export function CandidateEmailDialog({ draft, onClose, onSent }: { draft: CandidateEmailDraft; onClose: () => void; onSent?: () => void }) {
    const { application } = draft;
    const to = application.profile?.contact?.email || application.email;
    const [templateId, setTemplateId] = useState(draft.templateId);
    const [type, setType] = useState(draft.type);
    const [subject, setSubject] = useState(draft.subject);
    const [body, setBody] = useState(draft.body);
    const [error, setError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);

    function pickTemplate(id: string) {
        const template = draft.templates.find((item) => String(item.id) === id);
        setTemplateId(id);
        setType(template?.type);
        setSubject(fill((template ?? BLANK).subject, application));
        setBody(fill((template ?? BLANK).body, application));
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        setSending(true);
        setError(null);
        try {
            await sendCandidateEmail({ to, subject, body, application_id: application.id, template_type: type });
            toastSuccess(`Email sent to ${to}.`);
            onSent?.();
            onClose();
        } catch (err) {
            setError(err instanceof ApiError ? firstFieldError(err.errors) || err.message : 'Could not send the email.');
        } finally {
            setSending(false);
        }
    }

    return (
        <FormDialog
            title={draft.prompt?.title ?? 'Send email'}
            description={draft.prompt?.intro ?? 'Write your message, or start from one of your templates.'}
            busy={sending}
            error={error}
            submitLabel="Send"
            closeLabel={draft.prompt ? 'Skip' : 'Cancel'}
            busyLabel="Sending…"
            onSubmit={submit}
            onClose={onClose}
        >
            <p className="text-hj-muted m-0 -mt-2 text-[13px] [overflow-wrap:anywhere]">To: {to}</p>
            <EmailFields
                templates={draft.templates}
                templateId={templateId}
                subject={subject}
                body={body}
                onTemplate={pickTemplate}
                onSubject={setSubject}
                onBody={setBody}
            />
        </FormDialog>
    );
}

export async function listActiveTemplates() {
    const all = await listMailTemplates().catch(() => [] as MailTemplate[]);
    return all.filter((item) => item.is_active !== false);
}

export function BulkEmailDialog({
    applications,
    templates,
    onClose,
    onSent,
}: {
    applications: ApplicationItem[];
    templates: MailTemplate[];
    onClose: () => void;
    onSent: () => void;
}) {
    const [templateId, setTemplateId] = useState('blank');
    const [type, setType] = useState<MailTemplateType>();
    const [subject, setSubject] = useState(BLANK.subject);
    const [body, setBody] = useState(BLANK.body);
    const [error, setError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);

    function pickTemplate(id: string) {
        const template = templates.find((item) => String(item.id) === id);
        setTemplateId(id);
        setType(template?.type);
        setSubject((template ?? BLANK).subject);
        setBody((template ?? BLANK).body);
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        setSending(true);
        setError(null);
        try {
            const { queued } = await sendBulkCandidateEmail({ ids: applications.map((app) => app.id), subject, body, template_type: type });
            toastSuccess(`${plural(queued, 'email')} on the way.`);
            onSent();
            onClose();
        } catch (err) {
            setError(err instanceof ApiError ? firstFieldError(err.errors) || err.message : 'Could not send the emails.');
        } finally {
            setSending(false);
        }
    }

    return (
        <FormDialog
            title={`Email ${plural(applications.length, 'candidate')}`}
            description="Each person gets their own copy. {{candidate_name}} and {{job_title}} are filled in for each of them."
            busy={sending}
            error={error}
            submitLabel={`Send ${applications.length}`}
            closeLabel="Cancel"
            busyLabel="Sending…"
            onSubmit={submit}
            onClose={onClose}
        >
            <p className="text-hj-muted m-0 -mt-2 text-[13px] [overflow-wrap:anywhere]">To: {applications.map((app) => app.name).join(', ')}</p>
            <EmailFields
                templates={templates}
                templateId={templateId}
                subject={subject}
                body={body}
                onTemplate={pickTemplate}
                onSubject={setSubject}
                onBody={setBody}
            />
        </FormDialog>
    );
}

function EmailFields({
    templates,
    templateId,
    subject,
    body,
    onTemplate,
    onSubject,
    onBody,
}: {
    templates: MailTemplate[];
    templateId: string;
    subject: string;
    body: string;
    onTemplate: (id: string) => void;
    onSubject: (value: string) => void;
    onBody: (value: string) => void;
}) {
    return (
        <>
            <div>
                <label htmlFor="email-template" className={fieldLabelClass}>
                    Template
                </label>
                <select id="email-template" value={templateId} onChange={(event) => onTemplate(event.target.value)} className={fieldClass}>
                    <option value="blank">Blank</option>
                    {templates.map((template) => (
                        <option key={template.id} value={String(template.id)}>
                            {templateTypeLabel(template.type)}
                        </option>
                    ))}
                </select>
            </div>
            <div>
                <label htmlFor="email-subject" className={fieldLabelClass}>
                    Subject
                </label>
                <input id="email-subject" required value={subject} onChange={(event) => onSubject(event.target.value)} className={fieldClass} />
            </div>
            <div>
                <label htmlFor="email-body" className={fieldLabelClass}>
                    Message
                </label>
                <textarea
                    id="email-body"
                    required
                    rows={10}
                    value={body}
                    onChange={(event) => onBody(event.target.value)}
                    className={textareaClass}
                />
            </div>
        </>
    );
}
