export type MailTemplateType =
    | 'application_received'
    | 'shortlisted'
    | 'reject_from_short_list'
    | 'call_for_interview'
    | 'interview_reminder'
    | 'interview_rescheduled'
    | 'interview_cancelled'
    | 'reject_after_interview'
    | 'final_selection_round'
    | 'reject_from_selection'
    | 'confirm_hire';

export type MailTemplate = {
    id: number;
    type: MailTemplateType;
    subject: string;
    body: string;
    is_active: boolean;
    created_at?: string | null;
    updated_at?: string | null;
};

export type MailTemplateForm = {
    subject: string;
    body: string;
    is_active: boolean;
};

export type MailTemplateFormErrors = Partial<Record<'subject' | 'body', string>>;

export type MailTemplateTypeOption = {
    value: MailTemplateType;
    label: string;
    hint: string;
    placeholders: string[];
    subject: string;
    body: string;
};
