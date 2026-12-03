import type { NewTeamMember } from './types';

export function validateNewMember({ name, email, password }: NewTeamMember) {
    if (!name.trim()) return 'Enter their name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email address.';
    if (password.length < 8) return 'The password needs at least 8 characters.';
    return null;
}
