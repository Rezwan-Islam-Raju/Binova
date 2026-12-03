import type { InterviewerForm, InterviewerFormErrors } from './types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s().-]{6,50}$/;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

export function validatePhoto(file: File): string | undefined {
    if (!PHOTO_TYPES.includes(file.type)) return 'Photo must be a JPG, PNG, GIF or WebP image.';
    if (file.size > PHOTO_MAX_BYTES) return 'Photo must be 2 MB or smaller.';
    return undefined;
}

export function validateInterviewer(form: InterviewerForm): InterviewerFormErrors {
    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const errors: InterviewerFormErrors = {
        name: !name ? 'Enter a name.' : name.length > 255 ? 'Name must be 255 characters or fewer.' : undefined,
        email: !email ? 'Enter an email address.' : !EMAIL_PATTERN.test(email) ? 'Enter a valid email address.' : undefined,
        phone: phone && !PHONE_PATTERN.test(phone) ? 'Enter a valid phone number, e.g. +880 1712 345678.' : undefined,
        designation: form.designation.trim().length > 255 ? 'Designation must be 255 characters or fewer.' : undefined,
    };

    return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as InterviewerFormErrors;
}
