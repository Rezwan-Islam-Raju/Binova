import { useState, type FormEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import {
    Avatar,
    cardClass,
    ChoiceGroup,
    ConfirmDialog,
    fieldClass,
    FormDialog,
    FormField,
    inlineLinkClass,
    primaryButtonClass,
    StatusPill,
    toastSuccess,
} from '@/components/ui';
import { USERS, type User } from '@/data/mock';
import { cn } from '@/lib/utils';

const ROLES: [User['role'], string][] = [
    ['admin', 'Everything, including users, menu permissions and business settings.'],
    ['manager', 'Day-to-day work. Exact permissions are set from Menu permissions.'],
    ['salesman', 'Sales and customers. Exact permissions are set from Menu permissions.'],
];

const linkClass = cn(inlineLinkClass, 'inline-flex h-11 items-center');

function AddUserDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (u: User) => void }) {
    const [form, setForm] = useState({ name: '', email: '', role: 'salesman' as User['role'] });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function submit(e: FormEvent) {
        e.preventDefault();
        if (!form.name.trim()) return setError('Enter a name.');
        if (!form.email.includes('@')) return setError('Enter a valid email.');
        setError(null);
        setBusy(true);
        window.setTimeout(() => {
            setBusy(false);
            onAdded({ id: Date.now(), name: form.name.trim(), email: form.email.trim(), role: form.role, status: 'active' });
        }, 900);
    }

    return (
        <FormDialog
            title="Add a user"
            description="They get the default menus for their role. You can change menus later."
            busy={busy}
            error={error}
            submitLabel="Add user"
            onSubmit={submit}
            onClose={onClose}
        >
            <FormField id="u-name" label="Name">
                <input id="u-name" className={fieldClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="off" />
            </FormField>
            <FormField id="u-email" label="Email" hint="Can't be changed after the user is created.">
                <input id="u-email" type="email" className={fieldClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="off" />
            </FormField>
            <ChoiceGroup
                legend="Role"
                name="u-role"
                options={[
                    ['manager', 'Manager'],
                    ['salesman', 'Salesman'],
                ]}
                value={form.role}
                onChange={(role) => setForm({ ...form, role: role as User['role'] })}
                className="grid-cols-2"
            />
        </FormDialog>
    );
}

export function UsersPage() {
    const [users, setUsers] = useState(USERS);
    const [adding, setAdding] = useState(false);
    const [deactivating, setDeactivating] = useState<User | null>(null);
    const activeCount = users.filter((u) => u.status === 'active').length;

    return (
        <AppShell
            title="Users & roles"
            subtitle="Everyone who can sign in to your business"
            actions={
                <button type="button" onClick={() => setAdding(true)} className={cn(primaryButtonClass, 'h-10')}>
                    Add user
                </button>
            }
        >
            <div className="grid max-w-6xl gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
                <section className={cn(cardClass, '@container')}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-sb-border px-4 py-4 sm:px-5">
                        <h2 className="m-0 font-display text-[20px] font-semibold tracking-[-0.03em] text-sb-text">Users</h2>
                        <p className="m-0 text-[13px] text-sb-muted">
                            {users.length} people · {activeCount} active
                        </p>
                    </div>
                    <ul className="m-0 list-none p-0">
                        {users.map((u) => (
                            <li
                                key={u.id}
                                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t border-sb-border-soft px-4 py-4 first:border-t-0 sm:px-5 @xl:grid-cols-[minmax(0,1fr)_9rem_auto]"
                            >
                                <div className="col-span-2 flex min-w-0 items-center gap-3 @xl:col-span-1">
                                    <Avatar name={u.name} className={cn('h-10 w-10 text-[12px]', u.status === 'inactive' && 'opacity-50')} />
                                    <div className="min-w-0">
                                        <p className="m-0 text-[15px] font-medium break-words text-sb-text">
                                            {u.name}
                                            {u.isYou ? <span className="ml-2 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">You</span> : null}
                                        </p>
                                        <p className="m-0 text-[13px] [overflow-wrap:anywhere] text-sb-muted">{u.email}</p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    <StatusPill status={u.role} />
                                    {u.status === 'inactive' ? <StatusPill status="inactive" /> : null}
                                </div>
                                <div className="flex justify-end gap-x-4">
                                    {u.isYou ? (
                                        <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">My profile</span>
                                    ) : (
                                        <>
                                            <button type="button" className={linkClass} onClick={() => toastSuccess(`Opening menu access for ${u.name} (demo).`)}>
                                                Menus
                                            </button>
                                            {u.status === 'active' ? (
                                                <button type="button" onClick={() => setDeactivating(u)} className={cn(linkClass, 'text-sb-danger decoration-sb-danger-soft')}>
                                                    Deactivate
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className={linkClass}
                                                    onClick={() => {
                                                        setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, status: 'active' } : x)));
                                                        toastSuccess(`${u.name} can sign in again.`);
                                                    }}
                                                >
                                                    Activate
                                                </button>
                                            )}
                                        </>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <aside className={cn(cardClass, 'px-4 py-4 sm:px-5')}>
                    <h2 className="m-0 font-display text-[18px] font-semibold tracking-[-0.03em] text-sb-text">What each role can do</h2>
                    <dl className="m-0 mt-3 grid gap-3">
                        {ROLES.map(([role, text]) => (
                            <div key={role}>
                                <dt>
                                    <StatusPill status={role} />
                                </dt>
                                <dd className="m-0 mt-1 text-[14px] text-sb-muted">{text}</dd>
                            </div>
                        ))}
                    </dl>
                </aside>
            </div>

            {adding ? (
                <AddUserDialog
                    onClose={() => setAdding(false)}
                    onAdded={(u) => {
                        setAdding(false);
                        setUsers((list) => [...list, u]);
                        toastSuccess(`${u.name} was added as ${u.role}.`);
                    }}
                />
            ) : null}

            <ConfirmDialog
                open={Boolean(deactivating)}
                title="Deactivate this user?"
                description={deactivating ? `${deactivating.name} can't sign in until you activate them again. Their invoices and records stay.` : ''}
                confirmLabel="Deactivate"
                cancelLabel="Keep active"
                danger
                onConfirm={() => {
                    if (!deactivating) return;
                    setUsers((list) => list.map((x) => (x.id === deactivating.id ? { ...x, status: 'inactive' } : x)));
                    toastSuccess(`${deactivating.name} was deactivated.`);
                    setDeactivating(null);
                }}
                onCancel={() => setDeactivating(null)}
            />
        </AppShell>
    );
}
