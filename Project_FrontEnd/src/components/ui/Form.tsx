'use client';

import { useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { authFieldClass, fieldErrorClass, fieldHintClass, fieldLabelClass, inlineLinkClass } from './styles';

/* ---------- Label + input + hint/error ---------- */
export function FormField({
    id,
    label,
    error,
    hint,
    action,
    children,
}: {
    id: string;
    label: string;
    error?: string | null;
    hint?: ReactNode;
    /** Small link on the right of the label, e.g. "Forgot password?" */
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div>
            {action ? (
                <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label htmlFor={id} className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                        {label}
                    </label>
                    {action}
                </div>
            ) : (
                <label htmlFor={id} className={fieldLabelClass}>
                    {label}
                </label>
            )}
            {children}
            {error ? (
                <p id={`${id}-error`} className={fieldErrorClass}>
                    {error}
                </p>
            ) : hint ? (
                <div className={fieldHintClass}>{hint}</div>
            ) : null}
        </div>
    );
}

/* ---------- Password: Show / Hide on the right ---------- */
export function PasswordInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
    const [show, setShow] = useState(false);
    return (
        <div className="relative">
            <input
                {...props}
                type={show ? 'text' : 'password'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={cn(authFieldClass, 'pr-16', className)}
            />
            <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-pressed={show}
                className={cn(inlineLinkClass, 'absolute inset-y-0 right-0 px-3.5 text-[11px]')}
            >
                {show ? 'Hide' : 'Show'}
            </button>
        </div>
    );
}

/* ---------- Checkbox ---------- */
export function CheckboxField({
    checked,
    onChange,
    label,
    hint,
}: {
    checked: boolean;
    onChange: (value: boolean) => void;
    label: string;
    hint?: string;
}) {
    return (
        <label className="flex cursor-pointer items-start gap-3 py-2">
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="mt-1 size-4 shrink-0 accent-sb-brand"
            />
            <span className="font-sans text-[14px] tracking-normal text-sb-text normal-case">
                {label}
                {hint ? <span className="block text-[13px] text-sb-muted">{hint}</span> : null}
            </span>
        </label>
    );
}

/* ---------- Radio cards (Role, Invoice Type, etc.) ---------- */
export function ChoiceGroup({
    legend,
    name,
    options,
    value,
    onChange,
    className,
}: {
    legend: string;
    name: string;
    options: [string, string][];
    value: string;
    onChange: (value: string) => void;
    className?: string;
}) {
    return (
        <fieldset className="m-0 border-0 p-0">
            <legend className={fieldLabelClass}>{legend}</legend>
            <div className={cn('grid gap-2', className)}>
                {options.map(([key, label]) => (
                    <label
                        key={key}
                        className="flex h-11 cursor-pointer items-center justify-center border border-sb-border-strong px-2 text-center text-sb-text transition has-checked:border-sb-brand has-checked:bg-sb-brand-soft-bg has-focus-visible:ring-2 has-focus-visible:ring-sb-brand"
                    >
                        <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
                        {label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/* ---------- OTP: 4 digits in Binova ---------- */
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
    const length = digits.length;
    const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

    function focusIndex(index: number) {
        inputsRef.current[index]?.focus();
        inputsRef.current[index]?.select();
    }

    function applyCode(text: string) {
        const code = text.replace(/\D/g, '').slice(0, length);
        if (!code) return;
        onChange(Array.from({ length }, (_, i) => code[i] ?? ''));
        focusIndex(Math.min(code.length, length - 1));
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
        if (char && index < length - 1) focusIndex(index + 1);
    }

    function onKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Backspace' && !digits[index] && index > 0) focusIndex(index - 1);
    }

    return (
        <div>
            <p id={`${id}-label`} className="m-0 mb-2.5 block font-mono text-[12px] font-normal tracking-[0.06em] text-sb-muted uppercase">
                {label}
            </p>
            <div role="group" aria-labelledby={`${id}-label`} className="flex max-w-[16rem] gap-2 sm:gap-2.5">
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
                        className="aspect-square w-full min-w-0 rounded-none border border-sb-border-strong bg-sb-input text-center font-mono text-[clamp(1.125rem,1vw+0.9rem,1.5rem)] font-medium text-sb-text outline-none transition focus:border-sb-brand focus:ring-2 focus:ring-sb-brand/20"
                    />
                ))}
            </div>
        </div>
    );
}

export function emptyOtp(length = 4) {
    return Array<string>(length).fill('');
}
