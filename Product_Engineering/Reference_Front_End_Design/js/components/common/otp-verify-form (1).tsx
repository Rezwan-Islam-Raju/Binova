import { AuthFormError, authErrorMessage } from '@/components/common/auth-shell';
import { OTP_LENGTH, OtpCodeInput, emptyOtp, focusOtp } from '@/components/common/otp-code-input';
import { SubmitButton } from '@/components/ui';
import { useCooldown } from '@/config/useCooldown';
import { toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { authFormStack, authInlineLink, authSwitchGap } from '@/pages/landing/styles';
import { FormEvent, useEffect, useRef, useState } from 'react';

export function OtpVerifyForm<T>({
    verify,
    resend,
    onVerified,
}: {
    verify: (otp: string) => Promise<T>;
    resend: () => Promise<unknown>;
    onVerified: (result: T) => void;
}) {
    const [digits, setDigits] = useState<string[]>(emptyOtp);
    const [processing, setProcessing] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const cooldown = useCooldown(60);
    const lastTried = useRef('');
    const code = digits.join('');

    async function submit() {
        lastTried.current = code;
        setError(null);
        setProcessing(true);
        try {
            onVerified(await verify(code));
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setProcessing(false);
        }
    }

    useEffect(() => {
        if (code.length === OTP_LENGTH && code !== lastTried.current && !processing) void submit();
    });

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        if (code.length !== OTP_LENGTH) setError('Enter the 6-digit verification code.');
        else void submit();
    }

    async function onResend() {
        setResending(true);
        setError(null);
        try {
            await resend();
            toastSuccess('A new code is on its way.');
            setDigits(emptyOtp());
            lastTried.current = '';
            cooldown.restart();
            focusOtp();
        } catch (err) {
            setError(authErrorMessage(err));
        } finally {
            setResending(false);
        }
    }

    return (
        <>
            <form onSubmit={onSubmit} className={authFormStack}>
                <OtpCodeInput digits={digits} onChange={setDigits} />
                <AuthFormError message={error} />
                <SubmitButton processing={processing} processingLabel="Verifying…" disabled={code.length !== OTP_LENGTH}>
                    Verify code
                </SubmitButton>
            </form>

            <p className={authSwitchGap}>
                Didn&apos;t get a code?{' '}
                {cooldown.left > 0 ? (
                    <span className="tabular-nums">You can ask for a new one in {cooldown.left}s</span>
                ) : (
                    <button type="button" onClick={() => void onResend()} disabled={resending} className={cn(authInlineLink, 'disabled:opacity-60')}>
                        {resending ? 'Sending…' : 'Resend'}
                    </button>
                )}
            </p>
        </>
    );
}
