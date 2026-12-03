import { AppShell, AvatarBubble, StatusPill } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
    ChoiceGroup,
    FormDialog,
    Skeleton,
    fieldClass,
    fieldLabelClass,
    inlineLinkClass,
    secondaryButtonClass,
    submitButtonClass,
} from '@/components/ui';
import { useRole } from '@/config/useRole';
import { ApiError, firstFieldError } from '@/lib/api-client';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { addTeamMember, changeTeamRole, listTeam, removeTeamMember, resendTeamWelcome } from './api';
import type { NewTeamMember, TeamMember, TeamRole } from './types';
import { validateNewMember } from './validation';

const cardClass = 'border border-hj-border bg-hj-card';
const linkClass = cn(inlineLinkClass, 'inline-flex h-11 items-center');
const ROLES: [TeamRole, string][] = [
    ['owner', 'Everything, including buying and changing plans.'],
    ['admin', 'Everything except paying for plans. Can add and remove people.'],
    ['member', 'Jobs, applicants and interviews. No settings, team changes or deleting jobs.'],
];
const EMPTY: NewTeamMember = { name: '', email: '', phone: '', role: 'member', password: '' };

function generatePassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => chars[n % chars.length]).join('');
}

function SignInDetails({ member, password, onClose }: { member: TeamMember; password: string; onClose: () => void }) {
    const preRef = useRef<HTMLPreElement>(null);
    const details = `Sign in to HireJudge: ${route('login')}\nEmail: ${member.email}\nTemporary password: ${password}`;

    return (
        <FormDialog
            title={`${member.name} was added`}
            description="We emailed them a sign-in link. Share these details too. This is the only time you'll see the password."
            busy={false}
            error={null}
            submitLabel="Copy details"
            onSubmit={(event) => {
                event.preventDefault();
                (navigator.clipboard?.writeText(details) ?? Promise.reject()).then(
                    () => toastSuccess('Sign-in details copied.'),
                    () => {
                        if (preRef.current) window.getSelection()?.selectAllChildren(preRef.current);
                        toastError('Copying is blocked here. The details are selected, so press Ctrl+C or ⌘C.');
                    },
                );
            }}
            onClose={onClose}
        >
            <pre
                ref={preRef}
                className="border-hj-border bg-hj-bg text-hj-text m-0 border p-4 font-mono text-[13px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap"
            >
                {details}
            </pre>
        </FormDialog>
    );
}

function AddMemberDialog({ onAdded, onClose }: { onAdded: (member: TeamMember, password: string) => void; onClose: () => void }) {
    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const field = (key: keyof NewTeamMember) => ({
        id: `member-${key}`,
        value: form[key],
        onChange: (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value })),
        className: fieldClass,
    });

    async function submit(event: FormEvent) {
        event.preventDefault();
        const problem = validateNewMember(form);
        setError(problem);
        if (problem) return;

        setSaving(true);
        try {
            onAdded(await addTeamMember(form), form.password);
        } catch (err) {
            setError(err instanceof ApiError ? firstFieldError(err.errors) || err.message : 'Could not add this person.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <FormDialog
            title="Add a team member"
            description="They'll get a sign-in email. After you add them, you can copy their sign-in details to share."
            busy={saving}
            error={error}
            submitLabel="Add member"
            onSubmit={submit}
            onClose={onClose}
        >
            <div>
                <label htmlFor="member-name" className={fieldLabelClass}>
                    Name
                </label>
                <input {...field('name')} autoComplete="off" />
            </div>
            <div>
                <label htmlFor="member-email" className={fieldLabelClass}>
                    Work email
                </label>
                <input {...field('email')} type="email" autoComplete="off" />
            </div>
            <div>
                <label htmlFor="member-phone" className={fieldLabelClass}>
                    Phone (optional)
                </label>
                <input {...field('phone')} type="tel" />
            </div>
            <ChoiceGroup
                legend="Role"
                name="member-role"
                options={[
                    ['member', 'Member'],
                    ['admin', 'Admin'],
                ]}
                value={form.role}
                onChange={(role) => setForm((current) => ({ ...current, role: role as NewTeamMember['role'] }))}
                className="grid-cols-2"
            />
            <div>
                <label htmlFor="member-password" className={fieldLabelClass}>
                    Temporary password
                </label>
                <div className="flex gap-2">
                    <input {...field('password')} autoComplete="off" spellCheck={false} className={cn(fieldClass, 'font-mono')} />
                    <button
                        type="button"
                        onClick={() => setForm((current) => ({ ...current, password: generatePassword() }))}
                        className={cn(secondaryButtonClass, 'shrink-0 px-4')}
                    >
                        Generate
                    </button>
                </div>
            </div>
        </FormDialog>
    );
}

export default function TeamPage() {
    const { canManage } = useRole();
    const [members, setMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [added, setAdded] = useState<{ member: TeamMember; password: string } | null>(null);
    const [removing, setRemoving] = useState<TeamMember | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setMembers(await listTeam());
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not load your team.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function changeRole(member: TeamMember, role: 'admin' | 'member') {
        setBusyId(member.id);
        const updated = await changeTeamRole(member.id, role).catch(() => null);
        setBusyId(null);
        if (!updated) return;
        setMembers((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        toastSuccess(`${member.name} is now ${role === 'admin' ? 'an admin' : 'a member'}.`);
    }

    async function resend(member: TeamMember) {
        setBusyId(member.id);
        const sent = await resendTeamWelcome(member.id).then(
            () => true,
            () => false,
        );
        setBusyId(null);
        if (sent) toastSuccess(`Sign-in email sent to ${member.email}.`);
    }

    async function confirmRemove() {
        if (!removing) return;
        setBusyId(removing.id);
        const removed = await removeTeamMember(removing.id).then(
            () => true,
            () => false,
        );
        setBusyId(null);
        setRemoving(null);
        if (!removed) return;
        setMembers((list) => list.filter((item) => item.id !== removing.id));
        toastSuccess(`${removing.name} was removed from the team.`);
    }

    const admins = members.filter((member) => member.role !== 'member').length;

    return (
        <AppShell
            title="Team"
            subtitle="Everyone who can sign in to your company"
            actions={
                canManage ? (
                    <button type="button" onClick={() => setAdding(true)} className={cn(submitButtonClass, 'h-10 w-auto sm:h-10')}>
                        Add member
                    </button>
                ) : null
            }
        >
            <div className="grid max-w-6xl gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
                <section className={cn(cardClass, '@container')}>
                    <div className="border-hj-border flex flex-wrap items-baseline justify-between gap-x-4 border-b px-4 py-4 sm:px-5">
                        <h2 className="font-display text-hj-text m-0 text-[20px] font-semibold tracking-[-0.03em]">Members</h2>
                        <p className="text-hj-muted m-0 text-[13px]">
                            {loading ? 'Loading…' : `${members.length} ${members.length === 1 ? 'person' : 'people'} · ${admins} with admin access`}
                        </p>
                    </div>

                    {loading ? (
                        <div className="grid gap-3 p-4 sm:p-5">
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                        </div>
                    ) : error ? (
                        <div className="grid justify-items-start gap-3 px-4 py-6 sm:px-5">
                            <p className="text-hj-danger-soft m-0 text-[15px]">{error}</p>
                            <button type="button" onClick={() => void load()} className={secondaryButtonClass}>
                                Try again
                            </button>
                        </div>
                    ) : (
                        <ul className="m-0 list-none p-0">
                            {members.map((member) => {
                                const changeable = canManage && member.role !== 'owner' && !member.is_you;
                                return (
                                    <li
                                        key={member.id}
                                        className="border-hj-border-soft grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t px-4 py-4 first:border-t-0 sm:px-5 @xl:grid-cols-[minmax(0,1fr)_9rem_auto]"
                                    >
                                        <div className="col-span-2 flex min-w-0 items-center gap-3 @xl:col-span-1">
                                            <AvatarBubble name={member.name} avatar={member.avatar} className="h-10 w-10 shrink-0 text-[12px]" />
                                            <div className="min-w-0">
                                                <p className="text-hj-text m-0 text-[15px] font-medium break-words">
                                                    {member.name}
                                                    {member.is_you && (
                                                        <span className="text-hj-muted ml-2 font-mono text-[11px] tracking-[0.06em] uppercase">
                                                            You
                                                        </span>
                                                    )}
                                                </p>
                                                <p className="text-hj-muted m-0 text-[13px] [overflow-wrap:anywhere]">
                                                    {member.email}
                                                    {member.phone ? ` · ${member.phone}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <div>
                                            {changeable ? (
                                                <select
                                                    aria-label={`Role for ${member.name}`}
                                                    value={member.role}
                                                    disabled={busyId === member.id}
                                                    onChange={(event) => void changeRole(member, event.target.value as 'admin' | 'member')}
                                                    className={cn(fieldClass, 'h-10 w-30 @xl:w-36')}
                                                >
                                                    <option value="member">Member</option>
                                                    <option value="admin">Admin</option>
                                                </select>
                                            ) : (
                                                <StatusPill status={member.role} />
                                            )}
                                        </div>
                                        <div className="flex justify-end gap-x-4">
                                            {member.is_you && (
                                                <Link href={route('profile.show')} className={linkClass}>
                                                    Edit profile
                                                </Link>
                                            )}
                                            {canManage && !member.is_you && (
                                                <button
                                                    type="button"
                                                    title="Resend the sign-in email"
                                                    disabled={busyId === member.id}
                                                    onClick={() => void resend(member)}
                                                    className={linkClass}
                                                >
                                                    Resend
                                                </button>
                                            )}
                                            {changeable && (
                                                <button
                                                    type="button"
                                                    disabled={busyId === member.id}
                                                    onClick={() => setRemoving(member)}
                                                    className={cn(linkClass, 'text-hj-danger decoration-hj-danger-soft')}
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {canManage && !loading && members.length === 1 && (
                        <div className="border-hj-border-soft grid justify-items-start gap-3 border-t px-4 py-5 sm:px-5">
                            <p className="text-hj-muted m-0 text-[14px]">
                                It&apos;s just you so far. Add teammates so they can review applicants and run interviews with you.
                            </p>
                            <button type="button" onClick={() => setAdding(true)} className={secondaryButtonClass}>
                                Add your first teammate
                            </button>
                        </div>
                    )}
                </section>

                <aside className={cn(cardClass, 'px-4 py-4 sm:px-5')}>
                    <h2 className="font-display text-hj-text m-0 text-[18px] font-semibold tracking-[-0.03em]">What each role can do</h2>
                    <dl className="m-0 mt-3 grid gap-3">
                        {ROLES.map(([role, text]) => (
                            <div key={role}>
                                <dt>
                                    <StatusPill status={role} />
                                </dt>
                                <dd className="text-hj-muted m-0 mt-1 text-[14px]">{text}</dd>
                            </div>
                        ))}
                    </dl>
                    {!canManage && <p className="text-hj-muted m-0 mt-4 text-[13px]">Ask an owner or admin to add people or change roles.</p>}
                </aside>
            </div>

            {adding && (
                <AddMemberDialog
                    onClose={() => setAdding(false)}
                    onAdded={(member, password) => {
                        setAdding(false);
                        setMembers((list) => [...list, member]);
                        setAdded({ member, password });
                    }}
                />
            )}

            {added && <SignInDetails member={added.member} password={added.password} onClose={() => setAdded(null)} />}

            <ConfirmDialog
                open={Boolean(removing)}
                title="Remove from the team?"
                description={
                    removing ? `${removing.name} loses access to your company right away. Their notes, emails and interview feedback stay.` : ''
                }
                confirmLabel="Remove"
                cancelLabel="Keep"
                danger
                busy={busyId !== null && busyId === removing?.id}
                onConfirm={() => void confirmRemove()}
                onCancel={() => setRemoving(null)}
            />
        </AppShell>
    );
}
