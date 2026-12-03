import { AuthFormError, AuthShell, authErrorMessage } from '@/components/common/auth-shell';
import { NewPasswordFields } from '@/components/common/new-password-fields';
import { SubmitButton } from '@/components/ui';
import { toastSuccess } from '@/lib/toast';
import { authFormStack, authInlineLink, authSwitchGap } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { resetPassword } from './api';
import { validateResetPassword } from './validation';

type Props = {
    email: string;
};

const BRAND = {
    eyebrow: 'New password',
    headline: 'Choose a strong password for your account.',
    lede: 'Once saved, you can sign in and continue managing your hiring pipeline.',
};

export default function ResetPasswordPage({ email }: Props) {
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
        const validationError = validateResetPassword(payload);
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        try {
            await resetPassword(payload);
            toastSuccess('Password updated. You can sign in now.');
            router.visit(route('login'));
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setProcessing(false);
        }
    }

    return (
        <>
            <Head title="Reset password" />

            <AuthShell
                brand={BRAND}
                title="Reset password"
                subtitle={
                    <>
                        Set a new password for <span className="text-hj-text font-medium [overflow-wrap:anywhere]">{email}</span>.
                    </>
                }
            >
                <form onSubmit={onSubmit} className={authFormStack}>
                    <NewPasswordFields
                        label="New password"
                        password={password}
                        confirmation={passwordConfirmation}
                        onPasswordChange={setPassword}
                        onConfirmationChange={setPasswordConfirmation}
                    />

                    <AuthFormError message={error} />

                    <SubmitButton processing={processing} processingLabel="Saving…">
                        Update password
                    </SubmitButton>
                </form>

                <p className={authSwitchGap}>
                    <Link href={route('login')} className={authInlineLink}>
                        Back to sign in
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
