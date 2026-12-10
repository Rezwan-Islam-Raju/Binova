import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { submitButtonClass } from './styles';

type SubmitButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    processing: boolean;
    processingLabel: ReactNode;
    children: ReactNode;
};

/**
 * লোডিং অবস্থাসহ বাটন।
 * কাজ চলার সময়: বাঁয়ে ঘুরন্ত বৃত্ত, লেখা বদলে যায় ("Saving…"), নিচে ৩px চলমান দাগ।
 */
export function SubmitButton({
    processing,
    processingLabel,
    disabled = false,
    type = 'submit',
    className = submitButtonClass,
    children,
    ...rest
}: SubmitButtonProps) {
    return (
        <button
            type={type}
            disabled={processing || disabled}
            aria-busy={processing}
            className={cn(
                'relative inline-flex items-center justify-center gap-2 overflow-hidden aria-busy:cursor-progress aria-busy:opacity-100',
                className,
            )}
            {...rest}
        >
            {processing ? (
                <span
                    aria-hidden
                    className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                />
            ) : null}
            <span>{processing ? processingLabel : children}</span>
            {processing ? (
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-current/15">
                    <span className="block h-full w-1/3 animate-progress bg-current/70 motion-reduce:hidden" />
                </span>
            ) : null}
        </button>
    );
}
