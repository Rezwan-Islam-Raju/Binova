import { AuthShell } from '@/components/common/auth-shell';
import { OtpVerifyForm } from '@/components/common/otp-verify-form';
import { authInlineLink, authSwitchSecondary } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { resendPasswordResetOtp, verifyPasswordResetOtp } from './api';

type Props = {
    email: string;
};

const BRAND = {
    eyebrow: 'Verify identity',
    headline: 'Enter the 6-digit code we sent you.',
    lede: 'After verification you can choose a new password and get back to hiring.',
};

export default function VerifyResetCodePage({ email }: Props) {
    return (
        <>
            <Head title="Verify code" />

            <AuthShell
                brand={BRAND}
                title="Enter verification code"
                subtitle={
                    <>
                        We sent a 6-digit code to <span className="text-hj-text font-medium [overflow-wrap:anywhere]">{email}</span>.
                    </>
                }
            >
                <OtpVerifyForm
                    verify={(otp) => verifyPasswordResetOtp({ email, otp })}
                    resend={() => resendPasswordResetOtp({ email })}
                    onVerified={(result) => router.visit(route('password.reset', { email: result.email }))}
                />

                <p className={authSwitchSecondary}>
                    <Link href={route('password.request')} className={authInlineLink}>
                        Use a different email
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
