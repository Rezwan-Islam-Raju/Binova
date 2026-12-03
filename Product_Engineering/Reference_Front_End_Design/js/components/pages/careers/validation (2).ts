import type { PublicJobQuestion } from './types';

export type ApplyErrors = Record<string, string>;

export const RESUME_ACCEPT =
    '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const RESUME_TYPES = ['pdf', 'doc', 'docx'];
const RESUME_MAX_BYTES = 5 * 1024 * 1024;

export function validateResume(file: File | null): string | null {
    if (!file) return 'Attach your CV to apply.';
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!RESUME_TYPES.includes(extension)) return 'Upload a PDF or Word file (.pdf, .doc or .docx).';
    if (file.size > RESUME_MAX_BYTES) return 'This file is larger than 5 MB. Try a smaller PDF.';
    return null;
}

export function validateJobApplication(input: {
    name: string;
    email: string;
    resume: File | null;
    questions: PublicJobQuestion[];
    answers: Record<number, string | string[]>;
}): ApplyErrors {
    const errors: ApplyErrors = {};
    const email = input.email.trim();

    if (!input.name.trim()) errors.name = 'Enter your full name.';
    if (!email) errors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email, like name@example.com.';

    const resumeError = validateResume(input.resume);
    if (resumeError) errors.resume = resumeError;

    for (const question of input.questions) {
        const value = input.answers[question.id];
        if (question.is_required && (value == null || value === '' || (Array.isArray(value) && !value.length))) {
            errors[`q${question.id}`] = 'Please answer this question.';
        }
    }

    return errors;
}
