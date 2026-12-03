import { AuthFormError, AuthShell, authErrorMessage } from '@/components/common/auth-shell';
import { SubmitButton } from '@/components/ui';
import { authField, authFormStack, authInlineLink, authLabel, authSwitchGap } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { startRegistration } from './api';
import { validateRegisterStart } from './validation';

const BRAND = {
    eyebrow: 'Start free trial',
    headline: 'Create your account and start hiring in minutes.',
    lede: 'Full access for 14 days—publish jobs, score applicants, shortlist, interview, and hire from one workspace.',
};

export default function RegisterPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);

        const payload = { name, email };
        const validationError = validateRegisterStart(payload);
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        try {
            const result = await startRegistration(payload);
            router.visit(route('register.verify', { email: result.email }));
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setProcessing(false);
        }
    }

    return (
        <>
            <Head title="Create account" />

            <AuthShell brand={BRAND} title="Create account" subtitle="Enter your name and email to receive a verification code.">
                <form onSubmit={onSubmit} className={authFormStack}>
                    <div>
                        <label htmlFor="name" className={authLabel}>
                            Full name
                        </label>
                        <input
                            id="name"
                            type="text"
                            autoComplete="name"
                            autoCapitalize="words"
                            enterKeyHint="next"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={authField}
                            placeholder="Alex Morgan"
                        />
                    </div>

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
                        Next
                    </SubmitButton>
                </form>

                <p className={authSwitchGap}>
                    Already have an account?{' '}
                    <Link href={route('login')} className={authInlineLink}>
                        Sign in
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
