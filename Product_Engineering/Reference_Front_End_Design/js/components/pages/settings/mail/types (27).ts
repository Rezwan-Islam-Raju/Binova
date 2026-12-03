export type MailSettings = {
  id?: number;
  mail_driver?: string | null;
  mail_host?: string | null;
  mail_port?: number | null;
  mail_username?: string | null;
  mail_encryption?: string | null;
  mail_from_address?: string | null;
  mail_from_name?: string | null;
  is_enabled?: boolean;
  auto_status_emails?: boolean;
  use_hirejudge_mail?: boolean;
  has_mail_password?: boolean;
};
export type MailSettingsPayload = {
  mail_driver: "smtp" | "sendmail";
  mail_host?: string | null;
  mail_port?: number | null;
  mail_username?: string | null;
  mail_password?: string | null;
  mail_encryption?: "tls" | "ssl" | null;
  mail_from_address: string;
  mail_from_name: string;
  is_enabled?: boolean;
  auto_status_emails?: boolean;
  use_hirejudge_mail?: boolean;
};
export type MailForm = {
  use_hirejudge_mail: boolean;
  is_enabled: boolean;
  auto_status_emails: boolean;
  mail_driver: "smtp" | "sendmail";
  mail_host: string;
  mail_port: string;
  mail_username: string;
  mail_password: string;
  mail_encryption: "tls" | "ssl" | "";
  mail_from_address: string;
  mail_from_name: string;
};
export type MailFormErrors = Partial<Record<keyof MailForm, string>>;
export type SendCandidateEmailPayload = {
  to: string;
  subject: string;
  body: string;
  application_id?: number;
  template_type?: string;
};

export type SendBulkCandidateEmailPayload = {
  ids: number[];
  subject: string;
  body: string;
  template_type?: string;
};
