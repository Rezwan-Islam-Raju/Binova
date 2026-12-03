import { AuthFormError, AuthShell, authErrorMessage } from '@/components/common/auth-shell';
import { NewPasswordFields } from '@/components/common/new-password-fields';
import { SubmitButton } from '@/components/ui';
import { authFormStack, authInlineLink, authSwitchGap } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { completeRegistration } from './api';
import { validateRegisterComplete } from './validation';

type Props = {
    email: string;
};

const BRAND = {
    eyebrow: 'Almost done',
    headline: 'Choose a strong password for your account.',
    lede: 'Once saved, you can sign in and start hiring from one workspace.',
};

export default function RegisterPasswordPage({ email }: Props) {
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);

        const payload = {
            email,
            password,
            password_confirmation: passwordConfirmation,
        };
        const validationError = validateRegisterComplete(payload);
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        try {
            await completeRegistration(payload);
            router.visit(route('dashboard'));
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setProcessing(false);
        }
    }

    return (
        <>
            <Head title="Set password" />

            <AuthShell
                brand={BRAND}
                title="Set password"
                subtitle={
                    <>
                        Create a password for <span className="text-hj-text font-medium [overflow-wrap:anywhere]">{email}</span>.
                    </>
                }
            >
                <form onSubmit={onSubmit} className={authFormStack}>
                    <NewPasswordFields
                        password={password}
                        confirmation={passwordConfirmation}
                        onPasswordChange={setPassword}
                        onConfirmationChange={setPasswordConfirmation}
                    />

                    <AuthFormError message={error} />

                    <SubmitButton processing={processing} processingLabel="Creating account…">
                        Create account
                    </SubmitButton>
                </form>

                <p className={authSwitchGap}>
                    <Link href={route('register.verify', { email })} className={authInlineLink}>
                        Back to verification
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
