import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '@/components/layout/AuthShell';
import { authFieldClass, fieldHintClass, FormError, FormField, inlineLinkClass, PasswordInput, SubmitButton, toastSuccess } from '@/components/ui';
import { cn } from '@/lib/utils';

const BRAND = {
    eyebrow: 'Start free',
    headline: 'Set up your shop in minutes.',
    lede: 'You become the Admin of your business. Add managers and salesmen later from Users & roles.',
};

export function RegisterPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const longEnough = form.password.length >= 8;

    function set<K extends keyof typeof form>(key: K, value: string) {
        setForm((f) => ({ ...f, [key]: value }));
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        if (!form.name.trim()) return setError('Enter your name.');
        if (!form.email.includes('@')) return setError('Enter a valid email address.');
        if (!longEnough) return setError('Use at least 8 characters for your password.');
        setProcessing(true);
        window.setTimeout(() => {
            setProcessing(false);
            toastSuccess('Account created. Welcome to Binova.');
            navigate('/app/dashboard');
        }, 1200);
    }

    return (
        <AuthShell brand={BRAND} title="Create your account" subtitle="Name, email and a password. That's all we need to start.">
            <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
                <FormField id="name" label="Full name">
                    <input id="name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} className={authFieldClass} placeholder="Rakib Hasan" />
                </FormField>
                <FormField id="email" label="Email">
                    <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={form.email}
                        onChange={(e) => set('email', e.target.value)}
                        className={authFieldClass}
                        placeholder="you@business.com"
                    />
                </FormField>
                <div>
                    <FormField id="password" label="Password">
                        <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} />
                    </FormField>
                    <p className={cn(fieldHintClass, 'text-sm', longEnough && 'text-sb-success')}>{longEnough ? '✓ ' : ''}At least 8 characters</p>
                </div>

                <FormError message={error} />

                <SubmitButton processing={processing} processingLabel="Creating account…">
                    Create account
                </SubmitButton>
            </form>

            <p className="mt-6 text-center text-sm text-sb-muted sm:mt-8">
                Already have an account?{' '}
                <Link to="/login" className={inlineLinkClass}>
                    Sign in
                </Link>
            </p>
        </AuthShell>
    );
}
