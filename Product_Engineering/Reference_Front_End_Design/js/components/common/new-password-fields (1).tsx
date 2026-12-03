import { useState } from 'react';
import { cn } from '@/lib/utils';
import { authField, authFieldHint, authInlineLink, authLabel } from '@/pages/landing/styles';

const PASSWORD_MIN_LENGTH = 8;

const passwordInputProps = {
  autoComplete: 'new-password',
  autoCapitalize: 'none',
  autoCorrect: 'off',
  spellCheck: false,
  required: true,
} as const;

export function NewPasswordFields({
  password,
  confirmation,
  onPasswordChange,
  onConfirmationChange,
  label = 'Password',
}: {
  password: string;
  confirmation: string;
  onPasswordChange: (value: string) => void;
  onConfirmationChange: (value: string) => void;
  label?: string;
}) {
  const [show, setShow] = useState(false);
  const longEnough = password.length >= PASSWORD_MIN_LENGTH;
  const mismatch = confirmation !== '' && confirmation !== password;

  return (
    <>
      <div>
        <label htmlFor="password" className={authLabel}>
          {label}
        </label>
        <div className="relative">
          <input
            id="password"
            type={show ? 'text' : 'password'}
            enterKeyHint="next"
            aria-describedby="password-hint"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            className={cn(authField, 'pr-16')}
            {...passwordInputProps}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-pressed={show}
            aria-controls="password password_confirmation"
            className={cn(authInlineLink, 'absolute inset-y-0 right-0 px-3.5 text-[11px]')}
          >
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
        <p id="password-hint" className={cn(authFieldHint, longEnough && 'text-hj-success')}>
          {longEnough ? '✓ ' : ''}At least {PASSWORD_MIN_LENGTH} characters
        </p>
      </div>

      <div>
        <label htmlFor="password_confirmation" className={authLabel}>
          Confirm password
        </label>
        <input
          id="password_confirmation"
          type={show ? 'text' : 'password'}
          enterKeyHint="done"
          aria-describedby={mismatch ? 'confirm-hint' : undefined}
          aria-invalid={mismatch || undefined}
          value={confirmation}
          onChange={(e) => onConfirmationChange(e.target.value)}
          className={authField}
          {...passwordInputProps}
        />
        {mismatch ? (
          <p id="confirm-hint" className={cn(authFieldHint, 'text-hj-danger-soft')}>
            Passwords don&apos;t match yet
          </p>
        ) : null}
      </div>
    </>
  );
}
