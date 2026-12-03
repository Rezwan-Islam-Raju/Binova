import { AuthShell } from '@/components/common/auth-shell';
import { OtpVerifyForm } from '@/components/common/otp-verify-form';
import { authInlineLink, authSwitchSecondary } from '@/pages/landing/styles';
import { Head, Link, router } from '@inertiajs/react';
import { resendRegistrationOtp, verifyRegistrationOtp } from './api';

type Props = {
    email: string;
};

const BRAND = {
    eyebrow: 'Verify identity',
    headline: 'Enter the 6-digit code we sent you.',
    lede: 'After verification you can choose a password and finish signup.',
};

export default function RegisterVerifyPage({ email }: Props) {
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
                    verify={(otp) => verifyRegistrationOtp({ email, otp })}
                    resend={() => resendRegistrationOtp({ email })}
                    onVerified={(result) => router.visit(route('register.password', { email: result.email }))}
                />

                <p className={authSwitchSecondary}>
                    <Link href={route('register')} className={authInlineLink}>
                        Use a different email
                    </Link>
                </p>
            </AuthShell>
        </>
    );
}
