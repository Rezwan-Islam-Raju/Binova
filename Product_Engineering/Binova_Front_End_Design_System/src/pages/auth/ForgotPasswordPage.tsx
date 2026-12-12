import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '@/components/layout/AuthShell';
import {
    alertSuccessClass,
    authFieldClass,
    emptyOtp,
    fieldHintClass,
    FormError,
    FormField,
    inlineLinkClass,
    OtpCodeInput,
    PasswordInput,
    SubmitButton,
    toastSuccess,
} from '@/components/ui';
import { cn } from '@/lib/utils';

const BRAND = {
    eyebrow: 'Account recovery',
    headline: 'Get back into your shop in three short steps.',
    lede: 'We email you a 4-digit code. Enter it, then choose a new password.',
};

type Step = 'email' | 'code' | 'password';

const STEPS: { key: Step; label: string }[] = [
    { key: 'email', label: 'Email' },
    { key: 'code', label: 'Code' },
    { key: 'password', label: 'New password' },
];

/** Small progress indicator: orange bar under the active step */
function StepIndicator({ step }: { step: Step }) {
    const current = STEPS.findIndex((s) => s.key === step);
    return (
        <ol className="m-0 mb-6 grid list-none grid-cols-3 gap-2 p-0" aria-label="Progress">
            {STEPS.map((s, i) => (
                <li key={s.key} aria-current={i === current ? 'step' : undefined}>
                    <div className={cn('h-0.5 transition-colors duration-300', i <= current ? 'bg-sb-brand' : 'bg-sb-border-strong')} />
                    <p className={cn('m-0 mt-2 font-mono text-[11px] tracking-[0.06em] uppercase', i === current ? 'text-sb-text' : 'text-sb-muted')}>
                        {i + 1}. {s.label}
                    </p>
                </li>
            ))}
        </ol>
    );
}

export function ForgotPasswordPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState<Step>('email');
    const [email, setEmail] = useState('');
    const [digits, setDigits] = useState(emptyOtp(4));
    const [password, setPassword] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) return;
        const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => window.clearTimeout(t);
    }, [cooldown]);

    function fake(next: () => void) {
        setProcessing(true);
        window.setTimeout(() => {
            setProcessing(false);
            next();
        }, 1000);
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        if (step === 'email') {
            if (!email.includes('@')) return setError('Enter the email you signed up with.');
            return fake(() => {
                setStep('code');
                setCooldown(30);
            });
        }
        if (step === 'code') {
            if (digits.join('').length < 4) return setError('Enter all 4 digits.');
            return fake(() => setStep('password'));
        }
        if (password.length < 8) return setError('Use at least 8 characters.');
        fake(() => {
            toastSuccess('Password changed. Sign in with your new password.');
            navigate('/login');
        });
    }

    const copy = {
        email: { title: 'Forgot password', subtitle: 'Enter your email and we’ll send you a 4-digit code.', cta: 'Send code', busy: 'Sending…' },
        code: { title: 'Check your email', subtitle: `We sent a 4-digit code to ${email || 'your email'}. It expires in 10 minutes.`, cta: 'Verify code', busy: 'Checking…' },
        password: { title: 'Choose a new password', subtitle: 'Use at least 8 characters. You’ll sign in with it next time.', cta: 'Save password', busy: 'Saving…' },
    }[step];

    return (
        <AuthShell brand={BRAND} title={copy.title} subtitle={copy.subtitle}>
            <StepIndicator step={step} />

            <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate key={step}>
                {step === 'email' ? (
                    <FormField id="email" label="Email">
                        <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={authFieldClass}
                            placeholder="you@business.com"
                        />
                    </FormField>
                ) : null}

                {step === 'code' ? (
                    <>
                        <p className={alertSuccessClass}>Code sent. Check your inbox and spam folder.</p>
                        <OtpCodeInput digits={digits} onChange={setDigits} />
                        <button
                            type="button"
                            disabled={cooldown > 0}
                            onClick={() => {
                                setCooldown(30);
                                toastSuccess('A new code is on its way.');
                            }}
                            className={cn(inlineLinkClass, 'self-start disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60')}
                        >
                            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                        </button>
                    </>
                ) : null}

                {step === 'password' ? (
                    <div>
                        <FormField id="new-password" label="New password">
                            <PasswordInput id="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                        </FormField>
                        <p className={cn(fieldHintClass, 'text-sm', password.length >= 8 && 'text-sb-success')}>{password.length >= 8 ? '✓ ' : ''}At least 8 characters</p>
                    </div>
                ) : null}

                <FormError message={error} />

                <SubmitButton processing={processing} processingLabel={copy.busy}>
                    {copy.cta}
                </SubmitButton>
            </form>

            <p className="mt-6 text-center text-sm text-sb-muted sm:mt-8">
                Remembered it?{' '}
                <Link to="/login" className={inlineLinkClass}>
                    Back to sign in
                </Link>
            </p>
        </AuthShell>
    );
}
