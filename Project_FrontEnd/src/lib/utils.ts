import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Combine Tailwind classes; when the same kind of class appears twice, the last one wins */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
