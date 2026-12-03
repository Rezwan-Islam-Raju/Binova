import type { LookupItem, LookupKind } from './types';

export function lookupMaxLength(kind: LookupKind) {
    return kind === 'currencies' ? 8 : 80;
}

export function validateLookupName(value: string, kind: LookupKind, items: LookupItem[], exceptId?: number): string | undefined {
    const name = value.trim().replace(/\s+/g, ' ');
    const max = lookupMaxLength(kind);
    if (!name) return 'Enter a name.';
    if (name.length > max) return `Use ${max} characters or fewer.`;
    if (items.some((item) => item.id !== exceptId && item.name.toLowerCase() === name.toLowerCase())) {
        return `"${name}" is already in the list.`;
    }
    return undefined;
}
