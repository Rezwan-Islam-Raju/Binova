import { AppShell, AvatarBubble } from '@/components/app-shell';
import { ProfileSkeleton } from '@/components/skeleton';
import { CheckboxField, FormField, SubmitButton, fieldClass, secondaryButtonClass, submitButtonClass } from '@/components/ui';
import { ApiError } from '@/lib/api-client';
import { AuthUser, getStoredUser } from '@/lib/auth-storage';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { changeMyPassword, getMe, updateMyProfile } from './api';

const cardClass = 'border border-hj-border bg-hj-card p-4 @container sm:p-6';
const headingClass = 'font-display text-hj-text text-[20px] font-semibold tracking-[-0.03em]';
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const EMPTY_PASSWORDS = { current: '', next: '', confirm: '' };

export default function ProfilePage() {
    const [saved, setSaved] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [removeAvatar, setRemoveAvatar] = useState(false);
    const [emailPassword, setEmailPassword] = useState('');
    const [savingDetails, setSavingDetails] = useState(false);

    const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
    const [showPasswords, setShowPasswords] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    const fill = useCallback((user: AuthUser) => {
        setSaved(user);
        setName(user.name || '');
        setEmail(user.email || '');
        setPhone(user.phone || '');
        setAvatarFile(null);
        setAvatarPreview(user.avatar || null);
        setRemoveAvatar(false);
        setEmailPassword('');
    }, []);

    useEffect(() => {
        let cancelled = false;
        getMe()
            .catch(() => getStoredUser())
            .then((me) => {
                if (cancelled) return;
                if (me) fill(me);
                else setLoadError('Could not load your profile.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [fill]);

    useEffect(() => {
        if (!avatarFile) return;
        const url = URL.createObjectURL(avatarFile);
        setAvatarPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [avatarFile]);

    const emailChanged = Boolean(saved) && email.trim().toLowerCase() !== saved?.email.toLowerCase();
    const mismatch = passwords.confirm !== '' && passwords.confirm !== passwords.next;
    const passwordType = showPasswords ? 'text' : 'password';

    function onAvatarChange(file: File | null) {
        if (!file) return;
        if (!file.type.startsWith('image/') || file.size > AVATAR_MAX_BYTES) {
            toastError('Choose a JPG, PNG or WebP image up to 2 MB.');
            return;
        }
        setRemoveAvatar(false);
        setAvatarFile(file);
    }

    async function saveDetails(e: FormEvent) {
        e.preventDefault();
        setSavingDetails(true);
        try {
            const updated = await updateMyProfile({
                name,
                email,
                phone: phone.trim() || null,
                avatar: avatarFile,
                remove_avatar: removeAvatar && !avatarFile,
                current_password: emailChanged ? emailPassword : null,
            });
            fill(updated);
            toastSuccess('Profile saved.');
            router.reload({ only: ['auth'] });
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not save your profile.');
        } finally {
            setSavingDetails(false);
        }
    }

    async function savePassword(e: FormEvent) {
        e.preventDefault();
        if (mismatch) return;
        setSavingPassword(true);
        try {
            await changeMyPassword({ current_password: passwords.current, password: passwords.next, password_confirmation: passwords.confirm });
            setPasswords(EMPTY_PASSWORDS);
            toastSuccess('Password updated.');
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not update your password.');
        } finally {
            setSavingPassword(false);
        }
    }

    return (
        <AppShell title="Profile" subtitle="Account and password">
            {loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft mb-4 border px-4 py-3 text-[14px]">
                    {loadError}
                </div>
            ) : null}

            {loading ? (
                <ProfileSkeleton />
            ) : saved ? (
                <div className="grid max-w-6xl gap-6 xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-start">
                    <form onSubmit={saveDetails} className={cardClass}>
                        <h2 className={headingClass}>Personal details</h2>
                        <p className="text-hj-muted mt-1 text-[14px]">Shown to your team and on emails you send to candidates.</p>

                        <div className="mt-5 flex items-center gap-4">
                            <AvatarBubble name={name || 'User'} avatar={avatarPreview} className="size-16 shrink-0 text-[16px]" />
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                    <label
                                        className={cn(
                                            secondaryButtonClass,
                                            'has-[:focus-visible]:ring-hj-brand cursor-pointer has-[:focus-visible]:ring-2',
                                        )}
                                    >
                                        {avatarPreview ? 'Change photo' : 'Upload photo'}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                            onChange={(e) => onAvatarChange(e.target.files?.[0] ?? null)}
                                            className="sr-only"
                                        />
                                    </label>
                                    {avatarPreview ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setAvatarFile(null);
                                                setAvatarPreview(null);
                                                setRemoveAvatar(true);
                                            }}
                                            className="text-hj-danger-soft h-11 underline underline-offset-4"
                                        >
                                            Remove
                                        </button>
                                    ) : null}
                                </div>
                                <p className="text-hj-muted m-0 mt-1.5 text-[13px]">
                                    {removeAvatar ? 'Your photo will be removed when you save.' : 'JPG, PNG or WebP, up to 2 MB.'}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-4 @md:grid-cols-2">
                            <FormField id="profile-name" label="Full name">
                                <input
                                    id="profile-name"
                                    required
                                    autoComplete="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className={fieldClass}
                                />
                            </FormField>
                            <FormField
                                id="profile-email"
                                label="Email"
                                hint={emailChanged ? 'You sign in and reset your password with this email.' : undefined}
                            >
                                <input
                                    id="profile-email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={fieldClass}
                                />
                            </FormField>
                            <FormField id="profile-phone" label="Phone (optional)">
                                <input
                                    id="profile-phone"
                                    type="tel"
                                    autoComplete="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className={fieldClass}
                                />
                            </FormField>
                            {emailChanged ? (
                                <FormField id="profile-email-password" label="Current password" hint="Needed to change your email.">
                                    <input
                                        id="profile-email-password"
                                        type="password"
                                        required
                                        autoComplete="current-password"
                                        value={emailPassword}
                                        onChange={(e) => setEmailPassword(e.target.value)}
                                        className={fieldClass}
                                    />
                                </FormField>
                            ) : null}
                        </div>

                        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                            <button type="button" onClick={() => fill(saved)} className={secondaryButtonClass}>
                                Reset
                            </button>
                            <SubmitButton processing={savingDetails} processingLabel="Saving…" className={cn(submitButtonClass, 'w-auto')}>
                                Save details
                            </SubmitButton>
                        </div>
                    </form>

                    <form onSubmit={savePassword} className={cardClass}>
                        <h2 className={headingClass}>Change password</h2>
                        <p className="text-hj-muted mt-1 text-[14px]">Use at least 8 characters. You&apos;ll stay signed in on this device.</p>
                        <input type="email" autoComplete="username" value={saved.email} readOnly tabIndex={-1} aria-hidden className="sr-only" />

                        <div className="mt-5 grid gap-4 @lg:grid-cols-2">
                            <div className="@lg:col-span-2 @lg:max-w-[calc(50%-0.5rem)]">
                                <FormField id="password-current" label="Current password">
                                    <input
                                        id="password-current"
                                        type={passwordType}
                                        required
                                        autoComplete="current-password"
                                        value={passwords.current}
                                        onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                                        className={fieldClass}
                                    />
                                </FormField>
                            </div>
                            <FormField id="password-new" label="New password">
                                <input
                                    id="password-new"
                                    type={passwordType}
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    value={passwords.next}
                                    onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                                    className={fieldClass}
                                />
                            </FormField>
                            <FormField
                                id="password-confirm"
                                label="Confirm new password"
                                error={mismatch ? 'The new passwords do not match.' : undefined}
                            >
                                <input
                                    id="password-confirm"
                                    type={passwordType}
                                    required
                                    autoComplete="new-password"
                                    value={passwords.confirm}
                                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                                    aria-invalid={mismatch}
                                    aria-describedby={mismatch ? 'password-confirm-error' : undefined}
                                    className={fieldClass}
                                />
                            </FormField>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <CheckboxField label="Show passwords" checked={showPasswords} onChange={setShowPasswords} />
                            <SubmitButton processing={savingPassword} processingLabel="Updating…" className={cn(submitButtonClass, 'w-auto')}>
                                Update password
                            </SubmitButton>
                        </div>
                    </form>
                </div>
            ) : null}
        </AppShell>
    );
}
