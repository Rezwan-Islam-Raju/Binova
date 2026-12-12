import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '@/components/layout/AuthShell';
import { authFieldClass, FormError, FormField, inlineLinkClass, PasswordInput, SubmitButton } from '@/components/ui';
import { cn } from '@/lib/utils';

const BRAND = {
    eyebrow: 'Inventory & sales workspace',
    headline: 'Sign in and pick up your shop where you left off.',
    lede: 'Track FIFO stock, raise invoices, collect dues and see your real profit — in one place.',
};

export function LoginPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        if (!email.includes('@')) return setError('Enter a valid email address.');
        if (password.length < 8) return setError('Your password has at least 8 characters.');
        setProcessing(true);
        // Demo: in the real app /auth/login would be called here and a JWT returned
        window.setTimeout(() => {
            setProcessing(false);
            navigate('/app/dashboard');
        }, 1200);
    }

    return (
        <AuthShell brand={BRAND} title="Sign in" subtitle="Welcome back. Enter your details to continue.">
            <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
                <FormField id="email" label="Email">
                    <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={authFieldClass}
                        placeholder="you@business.com"
                    />
                </FormField>

                <FormField
                    id="password"
                    label="Password"
                    action={
                        <Link to="/forgot-password" className={cn(inlineLinkClass, 'text-[11px]')}>
                            Forgot password?
                        </Link>
                    }
                >
                    <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </FormField>

                <FormError message={error} />

                <SubmitButton processing={processing} processingLabel="Signing in…">
                    Sign in
                </SubmitButton>
            </form>

            <p className="mt-6 text-center text-sm text-sb-muted sm:mt-8">
                Don&apos;t have an account?{' '}
                <Link to="/register" className={inlineLinkClass}>
                    Create an account
                </Link>
            </p>
        </AuthShell>
    );
}
