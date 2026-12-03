import { apiRequest } from '@/lib/api-client';
import type { MailTemplate, MailTemplateForm, MailTemplateType, MailTemplateTypeOption } from './types';

const BASIC_PLACEHOLDERS = ['{{candidate_name}}', '{{job_title}}', '{{company_name}}'];
const INTERVIEW_PLACEHOLDERS = [
    ...BASIC_PLACEHOLDERS,
    '{{scheduled_at}}',
    '{{interview_type}}',
    '{{meeting_link}}',
    '{{location}}',
    '{{interviewers}}',
];
const MANUAL_HINT = 'Used when you email a candidate from their application.';
const SIGN_OFF = ['', 'Best regards,', '{{company_name}}'];
const text = (...lines: string[]) => [...lines, ...SIGN_OFF].join('\n');

export const MAIL_TEMPLATE_TYPES: MailTemplateTypeOption[] = [
    {
        value: 'application_received',
        label: 'Application received',
        hint: 'Sent automatically after someone applies.',
        placeholders: BASIC_PLACEHOLDERS,
        subject: 'We received your application for {{job_title}}',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Thank you for applying for the {{job_title}} role at {{company_name}}. We have received your application and our team is reviewing it now.',
            '',
            'If your profile is a good match, we will contact you about the next steps.',
        ),
    },
    {
        value: 'shortlisted',
        label: 'Shortlisted',
        hint: MANUAL_HINT,
        placeholders: BASIC_PLACEHOLDERS,
        subject: 'Good news about your application for {{job_title}}',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Thank you for applying for the {{job_title}} role at {{company_name}}. We are happy to tell you that you have been shortlisted.',
            '',
            'We will be in touch soon about the next step, usually an interview.',
        ),
    },
    {
        value: 'reject_from_short_list',
        label: 'Reject from shortlist',
        hint: MANUAL_HINT,
        placeholders: BASIC_PLACEHOLDERS,
        subject: 'Your application for {{job_title}}',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Thank you for your interest in the {{job_title}} role at {{company_name}} and for the time you put into your application.',
            '',
            'After careful review, we have decided not to move forward with your application at this time. We will keep your details on file for future openings.',
            '',
            'We wish you the best in your job search.',
        ),
    },
    {
        value: 'call_for_interview',
        label: 'Call for interview',
        hint: 'Sent automatically when you schedule an interview.',
        placeholders: INTERVIEW_PLACEHOLDERS,
        subject: 'Interview invitation: {{job_title}} at {{company_name}}',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Good news! We would like to invite you to an interview for the {{job_title}} role.',
            '',
            'When: {{scheduled_at}}',
            'How: {{interview_type}} {{meeting_link}} {{location}}',
            'With: {{interviewers}}',
            '',
            'If this time does not work for you, just reply to this email.',
        ),
    },
    {
        value: 'interview_reminder',
        label: 'Interview reminder',
        hint: 'Sent automatically the day before the interview.',
        placeholders: INTERVIEW_PLACEHOLDERS,
        subject: 'Reminder: your interview for {{job_title}} is coming up',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'This is a reminder about your interview for the {{job_title}} role at {{company_name}}.',
            '',
            'When: {{scheduled_at}}',
            'How: {{interview_type}} {{meeting_link}} {{location}}',
            'With: {{interviewers}}',
            '',
            'If anything has changed, just reply to this email.',
        ),
    },
    {
        value: 'interview_rescheduled',
        label: 'Interview rescheduled',
        hint: 'Sent automatically when you reschedule an interview.',
        placeholders: INTERVIEW_PLACEHOLDERS,
        subject: 'New time for your {{job_title}} interview',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Your interview for the {{job_title}} role has moved to a new time.',
            '',
            'When: {{scheduled_at}}',
            'How: {{interview_type}} {{meeting_link}} {{location}}',
            'With: {{interviewers}}',
            '',
            'Sorry for any inconvenience. If the new time does not work for you, just reply to this email.',
        ),
    },
    {
        value: 'interview_cancelled',
        label: 'Interview cancelled',
        hint: 'Sent automatically when you cancel an interview.',
        placeholders: INTERVIEW_PLACEHOLDERS,
        subject: 'Your {{job_title}} interview is cancelled',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'We are sorry to let you know that your interview for the {{job_title}} role on {{scheduled_at}} has been cancelled.',
            '',
            'We will be in touch soon about the next steps.',
        ),
    },
    {
        value: 'reject_after_interview',
        label: 'Reject after interview',
        hint: MANUAL_HINT,
        placeholders: BASIC_PLACEHOLDERS,
        subject: 'Update on your {{job_title}} interview',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Thank you for interviewing for the {{job_title}} role at {{company_name}}. We enjoyed speaking with you.',
            '',
            'After careful consideration, we have decided to move forward with other candidates whose experience more closely matches our needs right now.',
            '',
            'We appreciate your interest and wish you every success.',
        ),
    },
    {
        value: 'final_selection_round',
        label: 'Final selection round',
        hint: MANUAL_HINT,
        placeholders: BASIC_PLACEHOLDERS,
        subject: "You're in the final round for {{job_title}}",
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Congratulations! You have been selected for the final round for the {{job_title}} role at {{company_name}}.',
            '',
            'We will contact you shortly with the details of the next step.',
        ),
    },
    {
        value: 'reject_from_selection',
        label: 'Reject from selection',
        hint: MANUAL_HINT,
        placeholders: BASIC_PLACEHOLDERS,
        subject: 'Your application for {{job_title}}',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'Thank you for staying with us through every stage of the {{job_title}} hiring process. It was a difficult decision, but we have chosen another candidate for this role.',
            '',
            'You made a strong impression, and we would be glad to consider you for future openings at {{company_name}}.',
        ),
    },
    {
        value: 'confirm_hire',
        label: 'Confirm hire',
        hint: MANUAL_HINT,
        placeholders: BASIC_PLACEHOLDERS,
        subject: 'Welcome to {{company_name}}!',
        body: text(
            'Hi {{candidate_name}},',
            '',
            'We are delighted to offer you the {{job_title}} role at {{company_name}}. Welcome to the team!',
            '',
            'We will send you the details about your start date and next steps shortly. If you have any questions in the meantime, just reply to this email.',
        ),
    },
];

export function templateTypeLabel(type: string) {
    if (type === 'freeform') return 'Freeform';
    return MAIL_TEMPLATE_TYPES.find((t) => t.value === type)?.label || type.replace(/_/g, ' ');
}

export async function listMailTemplates() {
    return apiRequest<MailTemplate[]>('/mail/templates', { silent: true });
}

export async function createMailTemplate(type: MailTemplateType, form: MailTemplateForm) {
    return apiRequest<MailTemplate>('/mail/templates', {
        method: 'POST',
        body: { type, ...form },
    });
}

export async function updateMailTemplate(id: number, form: MailTemplateForm) {
    return apiRequest<MailTemplate>(`/mail/templates/${id}`, {
        method: 'PATCH',
        body: form,
    });
}

export async function deleteMailTemplate(id: number) {
    return apiRequest<null>(`/mail/templates/${id}`, { method: 'DELETE' });
}
