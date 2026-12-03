export function formatCount(n: number | null | undefined) {
    if (n == null || Number.isNaN(n)) return '0';
    return new Intl.NumberFormat('en-US').format(n);
}

export function formatDateTime(value?: string | null) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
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

export function statusLabel(status: string) {
    if (status === 'shortlisted') return 'Short List';
    return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function statusTone(status: string): 'neutral' | 'info' | 'success' | 'danger' {
    switch (status) {
        case 'hired':
        case 'selected':
        case 'published':
        case 'completed':
        case 'active':
            return 'success';
        case 'rejected':
        case 'closed':
        case 'archived':
        case 'cancelled':
        case 'canceled':
        case 'no_show':
        case 'failed':
            return 'danger';
        case 'shortlisted':
        case 'interview':
        case 'draft':
        case 'scheduled':
        case 'rescheduled':
        case 'admin':
        case 'owner':
        case 'pending':
        case 'review':
            return 'info';
        case 'member':
        case 'refunded':
        case 'expired':
            return 'neutral';
        default:
            return 'neutral';
    }
}

export function formatDeadline(value?: string | null) {
    if (!value) return '—';
    const date = new Date(`${value.slice(0, 10)}T12:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

export function formatMoney(amount?: number | string | null, currency = 'USD') {
    const n = typeof amount === 'string' ? Number(amount) : amount;
    if (n == null || Number.isNaN(n)) return '—';
    const digits = Number.isInteger(n) ? 0 : 2;
    try {
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency: currency || 'USD',
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
        }).format(n);
    } catch {
        return `${currency} ${n.toFixed(digits)}`;
    }
}

export function plural(count: number, word: string) {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function formatSalary(job: {
    is_salary_visible?: boolean;
    is_salary_negotiable?: boolean;
    salary_min?: number | string | null;
    salary_max?: number | string | null;
    salary_currency?: string | null;
    salary_period?: { name: string } | null;
}) {
    if (!job.is_salary_visible) return null;
    if (job.salary_min == null && job.salary_max == null) return null;
    const currency = job.salary_currency || 'BDT';
    const min = job.salary_min != null ? Number(job.salary_min).toLocaleString() : null;
    const max = job.salary_max != null ? Number(job.salary_max).toLocaleString() : null;
    const period = job.salary_period?.name ? ` / ${job.salary_period.name.toLowerCase()}` : '';
    const negotiable = job.is_salary_negotiable ? ' (negotiable)' : '';
    if (min && max) return `${currency} ${min} – ${max}${period}${negotiable}`;
    if (min) return `${currency} ${min}+${period}${negotiable}`;
    return `${currency} up to ${max}${period}${negotiable}`;
}

export function interviewDateKey(value: string) {
    const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function interviewTypeLabel(type: string) {
    if (type === 'online') return 'Video call';
    if (type === 'phone') return 'Phone';
    if (type === 'offline') return 'In person';
    return type;
}

export function paymentMethodLabel(value?: string | null) {
    if (!value) return '—';
    const [kind, issuer] = value.split('-', 2).map((part) => part.trim());
    if (!issuer || kind.toLowerCase() === issuer.toLowerCase()) return issuer || kind;
    return `${kind} · ${issuer}`;
}
