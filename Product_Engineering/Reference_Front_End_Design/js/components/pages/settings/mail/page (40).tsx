import { AppShell } from '@/components/app-shell';
import { SettingsSection } from '@/components/settings-nav';
import { MailSettingsSkeleton } from '@/components/skeleton';
import { CheckboxField, FormField, SaveBar, SubmitButton, fieldClass, inlineLinkClass, secondaryButtonClass } from '@/components/ui';
import { useUnsavedChangesGuard } from '@/config/useUnsavedChangesGuard';
import { ApiError } from '@/lib/api-client';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { getMailSettings, sendTestMail, updateMailSettings } from './api';
import type { MailForm, MailFormErrors, MailSettings } from './types';
import { validateMail } from './validation';

const DEFAULT_PORTS: Record<MailForm['mail_encryption'], string> = { tls: '587', ssl: '465', '': '25' };

const MODES = [
    {
        value: true,
        title: 'HireJudge mail',
        body: 'Ready to use. Emails come from noreply@hirejudge.com. Nothing to set up.',
    },
    {
        value: false,
        title: 'Your own email',
        body: 'Emails come from your address, e.g. careers@yourcompany.com. Needs SMTP details from your email provider.',
    },
];

const plainInputProps = {
    autoCapitalize: 'none',
    autoCorrect: 'off',
    spellCheck: false,
} as const;

function toForm(settings: MailSettings | null): MailForm {
    const hirejudge = settings ? Boolean(settings.use_hirejudge_mail || settings.mail_driver === 'hirejudge') : true;
    const encryption = settings?.mail_encryption;
    return {
        use_hirejudge_mail: hirejudge,
        is_enabled: settings?.is_enabled ?? true,
        auto_status_emails: settings?.auto_status_emails ?? true,
        mail_driver: settings?.mail_driver === 'sendmail' ? 'sendmail' : 'smtp',
        mail_host: settings?.mail_host ?? '',
        mail_port: settings?.mail_port ? String(settings.mail_port) : '587',
        mail_username: settings?.mail_username ?? '',
        mail_password: '',
        mail_encryption: encryption === 'tls' || encryption === 'ssl' ? encryption : settings?.mail_host ? '' : 'tls',
        mail_from_address: hirejudge ? '' : (settings?.mail_from_address ?? ''),
        mail_from_name: hirejudge ? '' : (settings?.mail_from_name ?? ''),
    };
}

export default function MailSettingsPage() {
    const { auth } = usePage<SharedData>().props;
    const hasCompany = Boolean(auth.user?.company_id);

    const [settings, setSettings] = useState<MailSettings | null>(null);
    const [form, setForm] = useState<MailForm>(() => toForm(null));
    const [saved, setSaved] = useState<MailForm>(form);
    const [errors, setErrors] = useState<MailFormErrors>({});
    const [loading, setLoading] = useState(hasCompany);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

    const dirty = JSON.stringify(form) !== JSON.stringify(saved);
    const ownMail = !form.use_hirejudge_mail;
    const smtp = form.mail_driver === 'smtp';
    const sender = ownMail
        ? `${form.mail_from_name.trim() || 'Your company'} <${form.mail_from_address.trim() || 'you@yourcompany.com'}>`
        : 'HireJudge <noreply@hirejudge.com>';

    function reset(next: MailSettings | null) {
        const nextForm = toForm(next);
        setSettings(next);
        setForm(nextForm);
        setSaved(nextForm);
        setErrors({});
    }

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            reset(await getMailSettings());
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load mail settings.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (hasCompany) void load();
    }, [hasCompany, load]);

    useUnsavedChangesGuard(dirty);

    function update<K extends keyof MailForm>(key: K, value: MailForm[K]) {
        setForm((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
        setTestResult(null);
    }

    function changeEncryption(value: MailForm['mail_encryption']) {
        const usingDefaultPort = Object.values(DEFAULT_PORTS).includes(form.mail_port);
        update('mail_encryption', value);
        if (usingDefaultPort) update('mail_port', DEFAULT_PORTS[value]);
    }

    function isValid() {
        const found = validateMail(form);
        const firstInvalid = Object.keys(found)[0];
        setErrors(found);
        if (!firstInvalid) return true;
        document.getElementById(`mail-${firstInvalid}`)?.focus();
        toastError('Please fix the highlighted fields.');
        return false;
    }

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        if (!isValid()) return;

        setSaving(true);
        try {
            reset(await updateMailSettings(form));
            toastSuccess('Mail settings saved.');
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not save mail settings.');
        } finally {
            setSaving(false);
        }
    }

    async function onTest() {
        if (!isValid()) return;

        setTesting(true);
        setTestResult(null);
        try {
            await sendTestMail(form);
            setTestResult({ ok: true, message: `Test email sent to ${auth.user?.email}. Check your inbox, and your spam folder too.` });
        } catch (err) {
            setTestResult({ ok: false, message: err instanceof ApiError ? err.message : 'Could not send the test email.' });
        } finally {
            setTesting(false);
        }
    }

    const fieldProps = (key: Exclude<keyof MailForm, 'use_hirejudge_mail' | 'is_enabled' | 'auto_status_emails'>) => ({
        id: `mail-${key}`,
        value: form[key],
        'aria-invalid': errors[key] ? true : undefined,
        'aria-describedby': errors[key] ? `mail-${key}-error` : undefined,
        onChange: (event: { target: { value: string } }) => update(key, event.target.value),
        className: fieldClass,
    });

    return (
        <AppShell title="Mail" subtitle="How HireJudge emails your candidates">
            {!hasCompany ? (
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Mail settings belong to your company profile.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            ) : loading ? (
                <MailSettingsSkeleton />
            ) : loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">We couldn&apos;t load your mail settings.</p>
                    <p className="m-0 mt-1">{loadError}</p>
                    <button type="button" onClick={() => void load()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Try again
                    </button>
                </div>
            ) : (
                <form onSubmit={onSubmit} noValidate className="space-y-4">
                    {!settings ? (
                        <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-3 text-[14px]">
                            <p className="m-0 font-medium">Candidate emails are off</p>
                            <p className="text-hj-muted m-0 mt-1">
                                Choose how to send, then save. Until then, candidates won&apos;t get any emails from you.
                            </p>
                        </div>
                    ) : null}

                    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
                        <div className="min-w-0 space-y-4">
                            <SettingsSection title="Sending method" subtitle="For every email candidates get">
                                <fieldset className="grid gap-3 sm:grid-cols-2">
                                    <legend className="sr-only">Sending method</legend>
                                    {MODES.map((mode) => (
                                        <label
                                            key={mode.title}
                                            className="border-hj-border-strong has-checked:border-hj-brand has-checked:bg-hj-brand-bg has-focus-visible:ring-hj-brand flex cursor-pointer gap-3 border p-4 transition has-focus-visible:ring-2"
                                        >
                                            <input
                                                type="radio"
                                                name="mail-mode"
                                                checked={form.use_hirejudge_mail === mode.value}
                                                onChange={() => update('use_hirejudge_mail', mode.value)}
                                                className="accent-hj-brand mt-1 size-4 shrink-0"
                                            />
                                            <span className="font-sans tracking-normal normal-case">
                                                <span className="text-hj-text block text-[15px] font-medium">{mode.title}</span>
                                                <span className="text-hj-muted mt-1 block text-[13px] leading-snug">{mode.body}</span>
                                            </span>
                                        </label>
                                    ))}
                                </fieldset>
                                <p className="text-hj-muted m-0 mt-4 text-[13px] [overflow-wrap:anywhere]">
                                    Candidates will see: <span className="text-hj-text font-mono">{sender}</span>
                                </p>
                            </SettingsSection>

                            <SettingsSection title="Automatic updates" subtitle="Emails that go out without you">
                                <CheckboxField
                                    label="Email candidates when their stage changes"
                                    hint="Shortlist, reject or move someone and the matching template goes out on its own. Turn this off to review each email before it is sent."
                                    checked={form.auto_status_emails}
                                    onChange={(checked) => update('auto_status_emails', checked)}
                                />
                            </SettingsSection>

                            {ownMail ? (
                                <>
                                    <SettingsSection title="Sender" subtitle="What candidates see">
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <FormField id="mail-mail_from_name" label="From name" error={errors.mail_from_name}>
                                                <input {...fieldProps('mail_from_name')} placeholder="Acme Careers" autoComplete="organization" />
                                            </FormField>
                                            <FormField
                                                id="mail-mail_from_address"
                                                label="From email"
                                                error={errors.mail_from_address}
                                                hint="Use an address your mail server is allowed to send from."
                                            >
                                                <input
                                                    {...fieldProps('mail_from_address')}
                                                    {...plainInputProps}
                                                    type="email"
                                                    inputMode="email"
                                                    placeholder="careers@yourcompany.com"
                                                    autoComplete="email"
                                                />
                                            </FormField>
                                        </div>
                                    </SettingsSection>

                                    <SettingsSection title="Mail server" subtitle="From your email provider">
                                        <div className="space-y-4">
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <FormField id="mail-mail_driver" label="Driver">
                                                    <select
                                                        {...fieldProps('mail_driver')}
                                                        onChange={(e) => update('mail_driver', e.target.value as MailForm['mail_driver'])}
                                                    >
                                                        <option value="smtp">SMTP</option>
                                                        <option value="sendmail">Sendmail</option>
                                                    </select>
                                                </FormField>
                                                {smtp ? (
                                                    <FormField
                                                        id="mail-mail_encryption"
                                                        label="Encryption"
                                                        hint="TLS with port 587 works for most providers."
                                                    >
                                                        <select
                                                            {...fieldProps('mail_encryption')}
                                                            onChange={(e) => changeEncryption(e.target.value as MailForm['mail_encryption'])}
                                                        >
                                                            <option value="tls">TLS</option>
                                                            <option value="ssl">SSL</option>
                                                            <option value="">None</option>
                                                        </select>
                                                    </FormField>
                                                ) : null}
                                            </div>

                                            {smtp ? (
                                                <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
                                                    <FormField id="mail-mail_host" label="SMTP host" error={errors.mail_host}>
                                                        <input
                                                            {...fieldProps('mail_host')}
                                                            {...plainInputProps}
                                                            inputMode="url"
                                                            placeholder="smtp.gmail.com"
                                                        />
                                                    </FormField>
                                                    <FormField id="mail-mail_port" label="Port" error={errors.mail_port}>
                                                        <input {...fieldProps('mail_port')} inputMode="numeric" placeholder="587" />
                                                    </FormField>
                                                </div>
                                            ) : null}

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <FormField id="mail-mail_username" label="Username" hint="Usually your full email address.">
                                                    <input {...fieldProps('mail_username')} {...plainInputProps} autoComplete="off" />
                                                </FormField>
                                                <FormField
                                                    id="mail-mail_password"
                                                    label="Password"
                                                    hint={
                                                        settings?.has_mail_password
                                                            ? 'A password is saved. Leave blank to keep it.'
                                                            : 'Gmail and Outlook need an app password, not your normal one.'
                                                    }
                                                >
                                                    <input
                                                        {...fieldProps('mail_password')}
                                                        type="password"
                                                        placeholder={settings?.has_mail_password ? '••••••••' : ''}
                                                        autoComplete="new-password"
                                                    />
                                                </FormField>
                                            </div>
                                        </div>
                                    </SettingsSection>
                                </>
                            ) : null}
                        </div>

                        <div className="xl:sticky xl:top-20">
                            <SettingsSection title="Send a test email" subtitle="Make sure it works">
                                <p className="text-hj-muted m-0 text-[14px]">
                                    We&apos;ll send a test email to <span className="text-hj-text [overflow-wrap:anywhere]">{auth.user?.email}</span>{' '}
                                    using the settings above, even before you save them.
                                </p>
                                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                                    <SubmitButton
                                        type="button"
                                        onClick={() => void onTest()}
                                        processing={testing}
                                        processingLabel="Sending…"
                                        className={cn(secondaryButtonClass, 'w-full sm:w-auto xl:w-full')}
                                    >
                                        Send test email
                                    </SubmitButton>
                                    <Link href={route('settings.mail-templates')} className={cn(inlineLinkClass, 'py-3')}>
                                        Edit email templates
                                    </Link>
                                </div>
                                {testResult ? (
                                    <p
                                        role="status"
                                        className={cn(
                                            'm-0 mt-4 border px-4 py-3 text-[14px] [overflow-wrap:anywhere]',
                                            testResult.ok
                                                ? 'border-hj-success-border bg-hj-success-bg text-hj-success'
                                                : 'border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft',
                                        )}
                                    >
                                        {testResult.ok ? '✓ ' : ''}
                                        {testResult.message}
                                    </p>
                                ) : null}
                            </SettingsSection>
                        </div>
                    </div>

                    {dirty || !settings ? (
                        <SaveBar
                            dirty={dirty}
                            saving={saving}
                            onDiscard={() => reset(settings)}
                            submitLabel="Save changes"
                            idleMessage="Save to turn on candidate emails"
                        />
                    ) : null}
                </form>
            )}
        </AppShell>
    );
}
