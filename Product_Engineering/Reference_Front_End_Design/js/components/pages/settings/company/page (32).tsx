import { AppShell } from '@/components/app-shell';
import { SettingsSection } from '@/components/settings-nav';
import { CompanySettingsSkeleton } from '@/components/skeleton';
import {
    FormField,
    SaveBar,
    SubmitButton,
    fieldClass,
    fieldErrorClass,
    fieldHintClass,
    inlineLinkClass,
    secondaryButtonClass,
    textareaClass,
} from '@/components/ui';
import { useFilePreview } from '@/config/useFilePreview';
import { useUnsavedChangesGuard } from '@/config/useUnsavedChangesGuard';
import { ApiError } from '@/lib/api-client';
import { copyLink } from '@/lib/clipboard';
import { Company, getStoredCompany } from '@/lib/company-storage';
import { companyLogoUrl } from '@/lib/media';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { createCompany, draftCompany, fetchMyCompany, updateCompany } from './api';
import type { CompanyForm, CompanyFormErrors } from './types';
import { DESCRIPTION_MAX, normalizeUrl, validateCompany, validateLogo } from './validation';

const SIZE_OPTIONS = ['1-10', '11-50', '51-200', '201-500', '500+'];

const TIMEZONES = Intl.supportedValuesOf('timeZone');

const INDUSTRY_OPTIONS = [
    'Information Technology',
    'Software / SaaS',
    'Finance / Banking',
    'Education',
    'Healthcare',
    'Retail / E-commerce',
    'Manufacturing',
    'Other',
];

const EMPTY_FORM: CompanyForm = {
    name: '',
    industry: '',
    size: '',
    description: '',
    website: '',
    linkedin: '',
    facebook: '',
    address: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    slug: '',
};

const linkInputProps = {
    type: 'text',
    inputMode: 'url',
    autoCapitalize: 'none',
    autoCorrect: 'off',
    spellCheck: false,
} as const;

function toForm(company: Company): CompanyForm {
    return {
        name: company.name ?? '',
        industry: company.industry ?? '',
        size: company.size ?? '',
        description: company.description ?? '',
        website: company.website ?? '',
        linkedin: company.linkedin ?? '',
        facebook: company.facebook ?? '',
        address: company.address ?? '',
        timezone: company.timezone ?? 'Asia/Dhaka',
        slug: company.slug ?? '',
    };
}

function withCurrent(options: string[], value: string) {
    return value && !options.includes(value) ? [value, ...options] : options;
}

export default function CompanySettingsPage() {
    const [company, setCompany] = useState<Company | null>(getStoredCompany());
    const [form, setForm] = useState<CompanyForm>(() => (company ? toForm(company) : EMPTY_FORM));
    const [saved, setSaved] = useState<CompanyForm>(form);
    const [logo, setLogo] = useState<File | null>(null);
    const [removeLogo, setRemoveLogo] = useState(false);
    const [errors, setErrors] = useState<CompanyFormErrors>({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [drafting, setDrafting] = useState(false);
    const [justCreated, setJustCreated] = useState(false);

    const dirty = logo !== null || removeLogo || JSON.stringify(form) !== JSON.stringify(saved);
    const logoUrl = useFilePreview(logo);
    const logoPreview = logoUrl ?? (removeLogo ? null : companyLogoUrl(company?.logo));
    const publicUrl = company ? route('company.public', company.slug) : '';
    const slugChanged = Boolean(company) && form.slug.trim() !== company?.slug;

    function reset(next: Company | null) {
        const nextForm = next ? toForm(next) : EMPTY_FORM;
        setCompany(next);
        setForm(nextForm);
        setSaved(nextForm);
        setLogo(null);
        setRemoveLogo(false);
        setErrors({});
    }

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            reset(await fetchMyCompany());
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load your company profile.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    useUnsavedChangesGuard(dirty);

    function update(key: keyof CompanyForm, value: string) {
        setForm((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
    }

    function pickLogo(file: File | undefined) {
        if (!file) return;
        const error = validateLogo(file);
        setErrors((current) => ({ ...current, logo: error ?? undefined }));
        if (error) return;
        setLogo(file);
        setRemoveLogo(false);
    }

    function dropLogo() {
        setLogo(null);
        setRemoveLogo(Boolean(company?.logo));
        setErrors((current) => ({ ...current, logo: undefined }));
    }

    async function onSubmit(e: FormEvent) {
        e.preventDefault();

        const found = validateCompany(form, Boolean(company));
        const firstInvalid = Object.keys(found)[0];
        if (firstInvalid) {
            setErrors(found);
            document.getElementById(`company-${firstInvalid}`)?.focus();
            toastError('Please fix the highlighted fields.');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                ...form,
                website: normalizeUrl(form.website),
                linkedin: normalizeUrl(form.linkedin),
                facebook: normalizeUrl(form.facebook),
                slug: company ? form.slug : undefined,
                logo,
                remove_logo: removeLogo,
            };
            const result = company ? await updateCompany(payload) : await createCompany(payload);
            setJustCreated(!company);
            reset(result);
            toastSuccess(company ? 'Company profile saved.' : 'Company profile created.');
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not save company profile.');
        } finally {
            setSaving(false);
        }
    }

    async function fillWithAi() {
        const name = form.name.trim();
        if (!name) {
            setErrors((current) => ({ ...current, name: 'Add your company name first.' }));
            document.getElementById('company-name')?.focus();
            return;
        }

        setDrafting(true);
        try {
            const draft = await draftCompany({ name, website: form.website.trim() || null });
            if (!draft.found) {
                toastError("The AI doesn't know this company. Please fill the details in yourself.");
                return;
            }

            const next = { ...form };
            let filled = 0;
            (['description', 'industry', 'size', 'address', 'website', 'linkedin', 'facebook'] as const).forEach((key) => {
                if (draft[key] && form[key].trim() === '') {
                    next[key] = draft[key];
                    filled += 1;
                }
            });
            if (filled) setForm(next);

            toastSuccess(
                filled
                    ? 'Filled from public information. Check every field before you save — the AI can be wrong.'
                    : 'Nothing left to fill — clear a field to look it up again.',
            );
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not look up this company right now.');
            else setErrors((current) => ({ ...current, name: err.message }));
        } finally {
            setDrafting(false);
        }
    }

    const fieldProps = (key: keyof CompanyForm) => ({
        id: `company-${key}`,
        value: form[key],
        'aria-invalid': errors[key] ? true : undefined,
        'aria-describedby': errors[key] ? `company-${key}-error` : undefined,
        onChange: (event: { target: { value: string } }) => update(key, event.target.value),
    });

    const displayName = form.name.trim() || 'Company';

    return (
        <AppShell title="Company" subtitle="Your company profile and careers page">
            {loading ? (
                <CompanySettingsSkeleton />
            ) : loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">We couldn&apos;t load your company profile.</p>
                    <p className="m-0 mt-1">{loadError}</p>
                    <button type="button" onClick={() => void load()} className={cn(inlineLinkClass, 'mt-2 inline-block')}>
                        Try again
                    </button>
                </div>
            ) : (
                <form onSubmit={onSubmit} noValidate className="space-y-4">
                    {!company ? (
                        <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-3 text-[14px]">
                            <p className="m-0 font-medium">Set up your company</p>
                            <p className="text-hj-muted m-0 mt-1">
                                Your profile appears on your careers page and every job you post. Only the name is required. You can fill in the rest
                                later.
                            </p>
                        </div>
                    ) : null}

                    {justCreated ? (
                        <div className="border-hj-success-border bg-hj-success-bg text-hj-success flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-[14px]">
                            <p className="m-0">Your company profile is live.</p>
                            <Link href={route('jobs.new')} className={inlineLinkClass}>
                                Post your first job →
                            </Link>
                        </div>
                    ) : null}

                    <SettingsSection title="Brand" subtitle="How candidates recognise you">
                        <div className="space-y-5">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="border-hj-border bg-hj-elevated flex size-20 shrink-0 items-center justify-center overflow-hidden border">
                                    {logoPreview ? (
                                        <img src={logoPreview} alt={`${displayName} logo`} className="size-full object-cover" />
                                    ) : (
                                        <span className="font-display text-hj-text text-2xl font-semibold">
                                            {displayName.slice(0, 1).toUpperCase()}
                                        </span>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap gap-x-5">
                                        <label className={cn(inlineLinkClass, 'focus-within:ring-hj-brand cursor-pointer py-3 focus-within:ring-2')}>
                                            {logoPreview ? 'Replace logo' : 'Upload logo'}
                                            <input
                                                id="company-logo"
                                                type="file"
                                                accept="image/jpeg,image/png,image/gif,image/webp"
                                                className="sr-only"
                                                onChange={(e) => {
                                                    pickLogo(e.target.files?.[0]);
                                                    e.target.value = '';
                                                }}
                                            />
                                        </label>
                                        {logoPreview ? (
                                            <button type="button" onClick={dropLogo} className={cn(inlineLinkClass, 'py-3')}>
                                                Remove
                                            </button>
                                        ) : null}
                                    </div>
                                    <p className={errors.logo ? fieldErrorClass : fieldHintClass}>
                                        {errors.logo ?? 'JPG, PNG, GIF or WebP · square works best · max 2 MB'}
                                    </p>
                                </div>
                            </div>

                            <FormField
                                id="company-name"
                                label="Company name"
                                error={errors.name}
                                hint="If your company is known online, the AI can fill the rest in. Check what it writes."
                            >
                                <input {...fieldProps('name')} autoComplete="organization" className={fieldClass} />
                            </FormField>

                            <SubmitButton
                                type="button"
                                processing={drafting}
                                processingLabel="Looking up…"
                                disabled={drafting}
                                onClick={() => void fillWithAi()}
                                className={cn(secondaryButtonClass, 'w-full sm:w-auto')}
                            >
                                Fill with AI
                            </SubmitButton>
                        </div>
                    </SettingsSection>

                    <SettingsSection title="About" subtitle="Helps candidates understand who you are">
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <FormField id="company-industry" label="Industry">
                                    <select {...fieldProps('industry')} className={fieldClass}>
                                        <option value="">Select industry</option>
                                        {withCurrent(INDUSTRY_OPTIONS, form.industry).map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>
                                <FormField id="company-size" label="Company size">
                                    <select {...fieldProps('size')} className={fieldClass}>
                                        <option value="">Select size</option>
                                        {withCurrent(SIZE_OPTIONS, form.size).map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt} employees
                                            </option>
                                        ))}
                                    </select>
                                </FormField>
                            </div>

                            <FormField
                                id="company-description"
                                label="Description"
                                error={errors.description}
                                hint={
                                    <span className="flex justify-between gap-3">
                                        <span>Shown on your careers page</span>
                                        <span className="tabular-nums">
                                            {form.description.length} / {DESCRIPTION_MAX}
                                        </span>
                                    </span>
                                }
                            >
                                <textarea
                                    {...fieldProps('description')}
                                    rows={5}
                                    className={textareaClass}
                                    placeholder="What does your company do, and what is it like to work there?"
                                />
                            </FormField>
                        </div>
                    </SettingsSection>

                    <SettingsSection title="Links & location" subtitle="Where candidates can learn more">
                        <div className="space-y-4">
                            <FormField id="company-website" label="Website" error={errors.website}>
                                <input
                                    {...fieldProps('website')}
                                    {...linkInputProps}
                                    onBlur={() => update('website', normalizeUrl(form.website))}
                                    className={fieldClass}
                                    placeholder="acme.com"
                                />
                            </FormField>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <FormField id="company-linkedin" label="LinkedIn" error={errors.linkedin}>
                                    <input
                                        {...fieldProps('linkedin')}
                                        {...linkInputProps}
                                        onBlur={() => update('linkedin', normalizeUrl(form.linkedin))}
                                        className={fieldClass}
                                        placeholder="linkedin.com/company/acme"
                                    />
                                </FormField>
                                <FormField id="company-facebook" label="Facebook" error={errors.facebook}>
                                    <input
                                        {...fieldProps('facebook')}
                                        {...linkInputProps}
                                        onBlur={() => update('facebook', normalizeUrl(form.facebook))}
                                        className={fieldClass}
                                        placeholder="facebook.com/acme"
                                    />
                                </FormField>
                            </div>
                            <FormField id="company-address" label="Address">
                                <input
                                    {...fieldProps('address')}
                                    autoComplete="street-address"
                                    className={fieldClass}
                                    placeholder="Banani, Dhaka-1213, Bangladesh"
                                />
                            </FormField>
                            <FormField
                                id="company-timezone"
                                label="Time zone"
                                error={errors.timezone}
                                hint="Interview times and emails use this time zone."
                            >
                                <select {...fieldProps('timezone')} className={fieldClass}>
                                    {withCurrent(TIMEZONES, form.timezone).map((zone) => (
                                        <option key={zone} value={zone}>
                                            {zone.replace(/_/g, ' ')}
                                        </option>
                                    ))}
                                </select>
                            </FormField>
                        </div>
                    </SettingsSection>

                    {company ? (
                        <SettingsSection title="Careers page" subtitle="Your public page for candidates">
                            <FormField
                                id="company-slug"
                                label="Careers page URL"
                                error={errors.slug}
                                hint={
                                    slugChanged ? (
                                        <span className="text-hj-danger-soft">Old links to /c/{company.slug} will stop working after you save.</span>
                                    ) : (
                                        'Renaming your company does not change this link.'
                                    )
                                }
                            >
                                <div className="flex">
                                    <span className="border-hj-border-strong bg-hj-elevated text-hj-muted inline-flex shrink-0 items-center border border-r-0 px-3 font-mono text-[13px]">
                                        /c/
                                    </span>
                                    <input
                                        {...fieldProps('slug')}
                                        {...linkInputProps}
                                        onChange={(e) => update('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                                        className={fieldClass}
                                    />
                                </div>
                            </FormField>

                            <div className="border-hj-border mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <p className="text-hj-text m-0 min-w-0 font-mono text-[13px] [overflow-wrap:anywhere]">{publicUrl}</p>
                                <div className="flex gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => void copyLink(publicUrl, 'Careers page link copied.')}
                                        className={secondaryButtonClass}
                                    >
                                        Copy link
                                    </button>
                                    <a href={publicUrl} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
                                        Open ↗
                                    </a>
                                </div>
                            </div>
                        </SettingsSection>
                    ) : null}

                    {dirty || !company ? (
                        <SaveBar
                            dirty={dirty}
                            saving={saving}
                            onDiscard={() => reset(company)}
                            submitLabel={company ? 'Save changes' : 'Create company'}
                            idleMessage="Only the company name is required"
                        />
                    ) : null}
                </form>
            )}
        </AppShell>
    );
}
