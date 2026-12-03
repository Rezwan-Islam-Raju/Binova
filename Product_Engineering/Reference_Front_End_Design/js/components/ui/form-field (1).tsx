import type { ReactNode } from 'react';
import { fieldErrorClass, fieldHintClass, fieldLabelClass } from './styles';

export function FormField({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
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
