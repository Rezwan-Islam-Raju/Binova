import { KeyboardEvent, useRef } from 'react';
import { cn } from '@/lib/utils';
import { authOtpCell, authOtpLabel, authOtpRow } from '@/pages/landing/styles';

export const OTP_LENGTH = 6;

export function emptyOtp(): string[] {
  return Array(OTP_LENGTH).fill('');
}

export function focusOtp(id = 'otp') {
  document.getElementById(`${id}-0`)?.focus();
}

export function OtpCodeInput({
  digits,
  onChange,
  id = 'otp',
  label = 'Verification code',
}: {
  digits: string[];
  onChange: (next: string[]) => void;
  id?: string;
  label?: string;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  function focusIndex(index: number) {
    inputsRef.current[index]?.focus();
    inputsRef.current[index]?.select();
  }

  function applyCode(text: string) {
    const code = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!code) return;
    onChange(Array.from({ length: OTP_LENGTH }, (_, i) => code[i] ?? ''));
    focusIndex(Math.min(code.length, OTP_LENGTH - 1));
  }

  function updateDigit(index: number, value: string) {
    const chars = value.replace(/\D/g, '');
    if (chars.length > 2) {
      applyCode(chars);
      return;
    }
    const char = chars.slice(-1);
    const next = [...digits];
    next[index] = char;
    onChange(next);
    if (char && index < OTP_LENGTH - 1) {
      focusIndex(index + 1);
    }
  }

  function onKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      focusIndex(index - 1);
    }
  }

  return (
    <div>
      <p id={`${id}-label`} className={cn(authOtpLabel, 'm-0')}>
        {label}
      </p>
      <div role="group" aria-labelledby={`${id}-label`} className={authOtpRow}>
        {digits.map((digit, index) => (
          <input
            key={index}
            id={`${id}-${index}`}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={digit}
            onChange={(e) => updateDigit(index, e.target.value)}
            onKeyDown={(e) => onKeyDown(index, e)}
            onPaste={(e) => {
              e.preventDefault();
              applyCode(e.clipboardData.getData('text'));
            }}
            aria-label={`Digit ${index + 1}`}
            className={authOtpCell}
          />
        ))}
      </div>
    </div>
  );
}
