import { AuthFormError, AuthShell, authErrorMessage } from '@/components/common/auth-shell';
import { SubmitButton } from '@/components/ui';
import { authField, authFormStack, authInlineLink, authLabel, authSwitchGap } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { sendPasswordResetOtp } from './api';
import { validateForgotPassword } from './validation';

const BRAND = {
    eyebrow: 'Account recovery',
    headline: 'Get back into your hiring workspace in a few clicks.',
    lede: 'Enter your email, verify a 6-digit code, then set a new password.',
};

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);

        const payload = { email };
        const validationError = validateForgotPassword(payload);
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        try {
            const result = await sendPasswordResetOtp(payload);
            router.visit(route('password.verify', { email: result.email }));
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setProcessing(false);
        }
    }

    return (
        <>
            <Head title="Forgot password" />

            <AuthShell brand={BRAND} title="Forgot password" subtitle="Enter your email and we'll send a 6-digit verification code.">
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
                            enterKeyHint="send"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={authField}
                            placeholder="you@company.com"
                        />
                    </div>

                    <AuthFormError message={error} />

                    <SubmitButton processing={processing} processingLabel="Sending…">
                        Send verification code
                    </SubmitButton>
                </form>

                <p className={authSwitchGap}>
                    Remember your password?{' '}
                    <Link href={route('login')} className={authInlineLink}>
                        Sign in
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
