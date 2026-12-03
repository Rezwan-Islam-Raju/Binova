import type {
  MailForm,
  MailSettings,
  MailSettingsPayload,
  SendBulkCandidateEmailPayload,
  SendCandidateEmailPayload,
} from './types';

import { apiRequest } from '@/lib/api-client';

export async function getMailSettings() {
  return apiRequest<MailSettings | null>('/mail/settings', {
    silent: true,
  });
}

function buildMailPayload(form: MailForm): MailSettingsPayload {
  const smtp = form.mail_driver === 'smtp';
  return {
    use_hirejudge_mail: form.use_hirejudge_mail,
    is_enabled: form.is_enabled,
    auto_status_emails: form.auto_status_emails,
    mail_driver: form.mail_driver,
    mail_host: smtp ? form.mail_host.trim() : null,
    mail_port: smtp ? Number(form.mail_port) : null,
    mail_username: form.mail_username.trim() || null,
    mail_password: form.mail_password.trim() || null,
    mail_encryption: smtp && form.mail_encryption ? form.mail_encryption : null,
    mail_from_address: form.mail_from_address.trim(),
    mail_from_name: form.mail_from_name.trim(),
  };
}

export async function updateMailSettings(form: MailForm) {
  return apiRequest<MailSettings>('/mail/settings', {
    method: 'PATCH',
    body: buildMailPayload(form),
  });
}

export async function sendTestMail(form: MailForm) {
  return apiRequest<null>('/mail/settings/test', {
    method: 'POST',
    body: buildMailPayload(form),
    silent: true,
  });
}

export async function sendCandidateEmail(payload: SendCandidateEmailPayload) {
  return apiRequest<{
    ok: true;
    to: string;
    subject: string;
    sent_at: string;
  }>('/mail/send', {
    method: 'POST',
    auth: true,
    silent: true,
    body: payload,
  });
}

export async function sendBulkCandidateEmail(payload: SendBulkCandidateEmailPayload) {
  return apiRequest<{ queued: number }>('/mail/send-bulk', {
    method: 'POST',
    auth: true,
    silent: true,
    body: payload,
  });
}
