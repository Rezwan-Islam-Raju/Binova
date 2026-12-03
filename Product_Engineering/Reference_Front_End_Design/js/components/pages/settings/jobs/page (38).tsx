import { AppShell } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { SettingsSection } from '@/components/settings-nav';
import {
    Skeleton,
    SubmitButton,
    fieldClass,
    fieldErrorClass,
    fieldLabelClass,
    inlineLinkClass,
    secondaryButtonClass,
    submitButtonClass,
} from '@/components/ui';
import { ApiError } from '@/lib/api-client';
import { plural } from '@/lib/format';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { createLookup, deleteLookup, listLookups, updateLookup } from './api';
import type { LookupItem, LookupKind } from './types';
import { lookupMaxLength, validateLookupName } from './validation';

const KIND_LABELS: Record<LookupKind, string> = {
    job_types: 'Job type',
    locations: 'Location',
    education: 'Education',
    currencies: 'Currency',
    salary_periods: 'Pay period',
};

const KINDS = Object.keys(KIND_LABELS) as LookupKind[];

const listClass = 'm-0 grid list-none grid-cols-1 gap-3 p-0 xl:grid-cols-2 2xl:grid-cols-3';

const sortByName = (list: LookupItem[]) => [...list].sort((a, b) => a.name.localeCompare(b.name));

const usage = (count: number) => (count === 0 ? 'Not used by any job yet' : `Used by ${plural(count, 'job')}`);

export default function JobSettingsPage() {
    const { auth } = usePage<SharedData>().props;
    const hasCompany = Boolean(auth.user?.company_id);

    const [kind, setKind] = useState<LookupKind>('job_types');
    const [items, setItems] = useState<LookupItem[]>([]);
    const [loading, setLoading] = useState(hasCompany);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [name, setName] = useState('');
    const [nameError, setNameError] = useState<string>();
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<{ id: number; name: string; error?: string } | null>(null);
    const [savingEdit, setSavingEdit] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<LookupItem | null>(null);
    const [deleting, setDeleting] = useState(false);
    const addInput = useRef<HTMLInputElement>(null);

    const label = KIND_LABELS[kind];
    const maxLength = lookupMaxLength(kind);

    useEffect(() => {
        if (!hasCompany) return;
        let cancelled = false;

        async function load() {
            setLoading(true);
            setLoadError(null);
            try {
                const list = await listLookups(kind);
                if (!cancelled) setItems(list);
            } catch (err) {
                if (!cancelled) setLoadError(err instanceof ApiError ? err.message : 'Could not load these values.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        void load();
        return () => {
            cancelled = true;
        };
    }, [hasCompany, kind, reloadKey]);

    function switchTab(next: LookupKind) {
        setKind(next);
        setName('');
        setNameError(undefined);
        setEditing(null);
    }

    async function onAdd(e: FormEvent) {
        e.preventDefault();
        const error = validateLookupName(name, kind, items);
        if (error) {
            setNameError(error);
            addInput.current?.focus();
            return;
        }

        setAdding(true);
        try {
            const created = await createLookup(kind, name);
            setItems((current) => sortByName([...current, created]));
            setName('');
            toastSuccess(`"${created.name}" added.`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not add it.');
        } finally {
            setAdding(false);
            addInput.current?.focus();
        }
    }

    async function onSaveEdit(e: FormEvent) {
        e.preventDefault();
        if (!editing) return;
        const error = validateLookupName(editing.name, kind, items, editing.id);
        if (error) {
            setEditing({ ...editing, error });
            return;
        }

        setSavingEdit(true);
        try {
            const updated = await updateLookup(kind, editing.id, editing.name);
            setItems((current) => sortByName(current.map((item) => (item.id === updated.id ? updated : item))));
            setEditing(null);
            toastSuccess(`Renamed to "${updated.name}".`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not rename it.');
        } finally {
            setSavingEdit(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;

        setDeleting(true);
        try {
            await deleteLookup(kind, deleteTarget.id);
            setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
            toastSuccess(`"${deleteTarget.name}" deleted.`);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not delete it.');
        } finally {
            setDeleting(false);
            setDeleteTarget(null);
        }
    }

    function deleteMessage(item: LookupItem) {
        if (!item.jobs_count) return `"${item.name}" will no longer appear in the job form.`;
        const jobs = item.jobs_count === 1 ? '1 job uses' : `${item.jobs_count} jobs use`;
        return kind === 'currencies'
            ? `${jobs} ${item.name}. Those jobs keep it, but you won't be able to pick it for new jobs.`
            : `${jobs} "${item.name}". Deleting it removes it from those jobs, so they will show no ${label.toLowerCase()}. To change the wording instead, use Edit.`;
    }

    if (!hasCompany) {
        return (
            <AppShell title="Job settings" subtitle="Manage dropdown values used when creating jobs">
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Job settings belong to your company profile.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell title="Job settings" subtitle="Manage dropdown values used when creating jobs">
            <div className="-mx-4 mb-4 flex [scrollbar-width:none] gap-x-2.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                {KINDS.map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        aria-pressed={kind === tab}
                        onClick={(e) => {
                            switchTab(tab);
                            e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
                        }}
                        className="text-hj-nav hover:text-hj-text aria-pressed:border-hj-brand aria-pressed:text-hj-text h-11 shrink-0 border-b-2 border-transparent px-3 transition"
                    >
                        {KIND_LABELS[tab]}
                    </button>
                ))}
            </div>

            <div className="space-y-4">
                <SettingsSection title={`Add ${label.toLowerCase()}`}>
                    <form onSubmit={onAdd} noValidate>
                        <label htmlFor="lookup-name" className={fieldLabelClass}>
                            Name
                        </label>
                        <div className="flex flex-col gap-3 sm:max-w-xl sm:flex-row">
                            <input
                                ref={addInput}
                                id="lookup-name"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setNameError(undefined);
                                }}
                                placeholder={kind === 'currencies' ? 'e.g. USD' : `New ${label.toLowerCase()}`}
                                maxLength={maxLength}
                                autoCapitalize={kind === 'currencies' ? 'characters' : 'sentences'}
                                aria-invalid={nameError ? true : undefined}
                                aria-describedby={nameError ? 'lookup-name-error' : undefined}
                                className={fieldClass}
                            />
                            <SubmitButton
                                processing={adding}
                                processingLabel="Adding…"
                                className={cn(submitButtonClass, 'shrink-0 sm:h-11 sm:w-auto')}
                            >
                                Add
                            </SubmitButton>
                        </div>
                        {nameError ? (
                            <p id="lookup-name-error" className={fieldErrorClass}>
                                {nameError}
                            </p>
                        ) : null}
                    </form>
                </SettingsSection>

                <SettingsSection title={`${label} list`} subtitle={loading ? undefined : plural(items.length, 'item')}>
                    {loading ? (
                        <div aria-busy="true" className={listClass}>
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-16" />
                            ))}
                        </div>
                    ) : loadError ? (
                        <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                            <p className="m-0">{loadError}</p>
                            <button
                                type="button"
                                onClick={() => setReloadKey((key) => key + 1)}
                                className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}
                            >
                                Try again
                            </button>
                        </div>
                    ) : items.length === 0 ? (
                        <p className="text-hj-muted m-0 text-[14px]">No {label.toLowerCase()} values yet. Add the first one above.</p>
                    ) : (
                        <ul className={listClass}>
                            {items.map((item) =>
                                editing?.id === item.id ? (
                                    <li key={item.id} className="border-hj-border border px-4 py-3">
                                        <form onSubmit={onSaveEdit} noValidate className="flex flex-wrap items-start gap-2.5">
                                            <div className="min-w-0 flex-1 basis-56">
                                                <input
                                                    aria-label={`${label} name`}
                                                    value={editing.name}
                                                    onChange={(e) => setEditing({ id: item.id, name: e.target.value })}
                                                    onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
                                                    maxLength={maxLength}
                                                    autoFocus
                                                    aria-invalid={editing.error ? true : undefined}
                                                    aria-describedby={editing.error ? 'lookup-edit-error' : undefined}
                                                    className={fieldClass}
                                                />
                                                {editing.error ? (
                                                    <p id="lookup-edit-error" className={fieldErrorClass}>
                                                        {editing.error}
                                                    </p>
                                                ) : null}
                                            </div>
                                            <div className="flex gap-2.5">
                                                <SubmitButton
                                                    processing={savingEdit}
                                                    processingLabel="Saving…"
                                                    className={cn(submitButtonClass, 'w-auto sm:h-11')}
                                                >
                                                    Save
                                                </SubmitButton>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditing(null)}
                                                    disabled={savingEdit}
                                                    className={secondaryButtonClass}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    </li>
                                ) : (
                                    <li key={item.id} className="border-hj-border flex flex-wrap items-center gap-x-4 gap-y-2 border px-4 py-3">
                                        <div className="min-w-0 flex-1 basis-40">
                                            <p className="text-hj-text m-0 truncate text-[15px] font-medium">{item.name}</p>
                                            <p className="text-hj-muted m-0 text-[13px]">{usage(item.jobs_count)}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setEditing({ id: item.id, name: item.name })}
                                                className={secondaryButtonClass}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(item)}
                                                className={cn(
                                                    secondaryButtonClass,
                                                    'text-hj-danger hover:border-hj-danger-border border-transparent',
                                                )}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </li>
                                ),
                            )}
                        </ul>
                    )}
                </SettingsSection>
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title={deleteTarget?.jobs_count ? `"${deleteTarget.name}" is in use` : `Delete "${deleteTarget?.name ?? ''}"?`}
                description={deleteTarget ? deleteMessage(deleteTarget) : ''}
                confirmLabel={deleteTarget?.jobs_count ? 'Delete anyway' : 'Delete'}
                danger
                busy={deleting}
                onConfirm={() => void confirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppShell>
    );
}
