import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Tailwind ক্লাস একসাথে করা; একই ধরনের ক্লাস থাকলে শেষেরটা জেতে */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
