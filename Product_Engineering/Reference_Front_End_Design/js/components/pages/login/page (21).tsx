import { AuthFormError, AuthShell, authErrorMessage } from '@/components/common/auth-shell';
import { SubmitButton } from '@/components/ui';
import { cn } from '@/lib/utils';
import { authField, authFlash, authFormStack, authInlineLink, authLabel, authSwitchGap, landingTextSmall } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { login } from './api';
import { validateLogin } from './validation';

type Props = {
    canResetPassword?: boolean;
    status?: string;
};

const BRAND = {
    eyebrow: 'AI hiring workspace',
    headline: 'Sign in and pick up your pipeline where you left off.',
    lede: 'Score applicants, shortlist with clarity, schedule interviews, and close hires—in one system.',
};

export default function LoginPage({ canResetPassword = true, status }: Props) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);

        const payload = { email, password, remember };
        const validationError = validateLogin(payload);
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        try {
            const result = await login(payload);
            setPassword('');
            router.visit(result.redirect_to ?? route('dashboard'));
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setProcessing(false);
        }
    }

    return (
        <>
            <Head title="Sign in" />

            <AuthShell brand={BRAND} title="Sign in" subtitle="Welcome back. Enter your details to continue.">
                {status ? <div className={authFlash}>{status}</div> : null}

                <form onSubmit={onSubmit} className={authFormStack}>
                    <div>
                        <label htmlFor="email" className={authLabel}>
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            enterKeyHint="next"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={authField}
                            placeholder="you@company.com"
                        />
                    </div>

                    <div>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                            <label htmlFor="password" className="text-hj-muted font-mono text-[12px] tracking-[0.06em] uppercase">
                                Password
                            </label>
                            {canResetPassword ? (
                                <Link href={route('password.request')} className={cn(authInlineLink, 'text-[11px]')}>
                                    Forgot password?
                                </Link>
                            ) : null}
                        </div>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                autoCapitalize="none"
                                autoCorrect="off"
                                spellCheck={false}
                                enterKeyHint="go"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={cn(authField, 'pr-16')}
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-pressed={showPassword}
                                className={cn(authInlineLink, 'absolute inset-y-0 right-0 px-3.5 text-[11px]')}
                            >
                                {showPassword ? 'Hide' : 'Show'}
                            </button>
                        </div>
                    </div>

                    <label className={cn('flex cursor-pointer items-center gap-2.5 py-2', landingTextSmall, 'text-hj-muted')}>
                        <input
                            type="checkbox"
                            checked={remember}
                            onChange={(e) => setRemember(e.target.checked)}
                            className="border-hj-border-strong bg-hj-input accent-hj-brand size-[18px] rounded-none"
                        />
                        Remember me
                    </label>

                    <AuthFormError message={error} />

                    <SubmitButton processing={processing} processingLabel="Signing in…">
                        Sign in
                    </SubmitButton>
                </form>

                <p className={authSwitchGap}>
                    Don&apos;t have an account?{' '}
                    <Link href={route('register')} className={authInlineLink}>
                        Create an account
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
