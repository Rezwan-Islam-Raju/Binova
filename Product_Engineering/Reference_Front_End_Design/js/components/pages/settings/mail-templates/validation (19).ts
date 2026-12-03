import type { MailTemplateForm, MailTemplateFormErrors } from './types';

const SUBJECT_MAX = 255;
export const BODY_MAX = 20000;

function unknownPlaceholder(value: string, placeholders: string[]): string | undefined {
    const unknown = value.match(/\{\{[^{}]*\}\}/g)?.find((token) => !placeholders.includes(token));
    return unknown ? `${unknown} isn't a placeholder for this email. Use one from the list below.` : undefined;
}

export function validateTemplate(form: MailTemplateForm, placeholders: string[]): MailTemplateFormErrors {
    const subject = form.subject.trim();
    const body = form.body.trim();
    const errors: MailTemplateFormErrors = {
        subject: !subject
            ? 'Enter a subject line.'
            : subject.length > SUBJECT_MAX
              ? `Subject must be ${SUBJECT_MAX} characters or fewer.`
              : unknownPlaceholder(subject, placeholders),
        body: !body
            ? 'Write the email message.'
            : body.length > BODY_MAX
              ? `Message must be ${BODY_MAX} characters or fewer.`
              : unknownPlaceholder(body, placeholders),
    };

    return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as MailTemplateFormErrors;
}
