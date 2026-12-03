import type { MailForm, MailFormErrors } from './types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateMail(form: MailForm): MailFormErrors {
  if (form.use_hirejudge_mail) return {};

  const port = Number(form.mail_port);
  const smtp = form.mail_driver === 'smtp';
  const errors: MailFormErrors = {
    mail_from_name: !form.mail_from_name.trim() ? 'Enter the sender name candidates will see.' : undefined,
    mail_from_address: !form.mail_from_address.trim()
      ? 'Enter the email address candidates will see.'
      : !EMAIL_PATTERN.test(form.mail_from_address.trim())
        ? 'Enter a valid email address.'
        : undefined,
    mail_host: smtp && !form.mail_host.trim() ? 'Enter your SMTP host, e.g. smtp.gmail.com.' : undefined,
    mail_port:
      smtp && (!Number.isInteger(port) || port < 1 || port > 65535)
        ? 'Enter a port between 1 and 65535.'
        : undefined,
  };

  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  ) as MailFormErrors;
}
