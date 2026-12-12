export type Tone = 'neutral' | 'info' | 'success' | 'danger' | 'brand';

export function formatCount(n: number | null | undefined) {
    if (n == null || Number.isNaN(n)) return '0';
    return new Intl.NumberFormat('en-US').format(n);
}

/** Money amount: ৳ 12,450.00 (per the Currency Code in Business Settings) */
export function formatMoney(amount: number | null | undefined, currency = 'BDT') {
    if (amount == null || Number.isNaN(amount)) return '—';
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency,
            currencyDisplay: 'narrowSymbol',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toFixed(2)}`;
    }
}

export function formatDate(value?: string | null) {
    if (!value) return '—';
    const date = new Date(`${value.slice(0, 10)}T12:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function initials(name?: string | null) {
    if (!name?.trim()) return '?';
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export function plural(count: number, word: string) {
    return `${formatCount(count)} ${word}${count === 1 ? '' : 's'}`;
}

export function statusLabel(status: string) {
    return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Binova status color variants */
export function statusTone(status: string): Tone {
    switch (status) {
        case 'active':
        case 'completed':
        case 'paid':
        case 'restock':
        case 'in_stock':
            return 'success';
        case 'inactive':
        case 'unpaid':
        case 'wastage':
        case 'out_of_stock':
            return 'danger';
        case 'partial':
        case 'low_stock':
            return 'brand';
        case 'draft':
        case 'admin':
        case 'manager':
        case 'returned':
            return 'info';
        default:
            return 'neutral';
    }
}
