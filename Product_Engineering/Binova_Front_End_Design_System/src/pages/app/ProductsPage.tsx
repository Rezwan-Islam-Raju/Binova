import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import {
    ActionsMenu,
    ChoiceGroup,
    ConfirmDialog,
    DataTable,
    EmptyState,
    fieldClass,
    FormDialog,
    FormField,
    Pagination,
    primaryButtonClass,
    StatusPill,
    TableSkeleton,
    Tabs,
    toastError,
    toastSuccess,
    type Column,
} from '@/components/ui';
import { LOWEST_QUANTITY, PRODUCTS, type Product } from '@/data/mock';
import { formatCount, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'active' | 'inactive' | 'low';
const PER_PAGE = 8;

function NewProductDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (p: Product) => void }) {
    const [form, setForm] = useState({ name: '', category: 'Apparel', unit: 'pcs', price: '', status: 'active' });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function submit(e: FormEvent) {
        e.preventDefault();
        if (!form.name.trim()) return setError('Give the product a name.');
        const price = Number(form.price);
        if (!(price >= 0) || form.price === '') return setError('Sales price must be 0 or more.');
        setError(null);
        setBusy(true);
        window.setTimeout(() => {
            setBusy(false);
            onCreated({
                id: Date.now(),
                code: `PRD-${String(PRODUCTS.length + 1).padStart(4, '0')}`,
                name: form.name.trim(),
                category: form.category,
                unit: form.unit,
                color: null,
                size: null,
                salesPrice: price,
                stock: 0,
                status: form.status as Product['status'],
            });
        }, 900);
    }

    return (
        <FormDialog
            title="Add a product"
            description="The product code is created for you. Add stock after saving."
            busy={busy}
            error={error}
            submitLabel="Add product"
            onSubmit={submit}
            onClose={onClose}
        >
            <FormField id="p-name" label="Product name">
                <input id="p-name" className={fieldClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Cotton T-Shirt" />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="p-category" label="Category">
                    <select id="p-category" className={fieldClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                        {['Apparel', 'Grocery', 'Household', 'Stationery'].map((c) => (
                            <option key={c}>{c}</option>
                        ))}
                    </select>
                </FormField>
                <FormField id="p-unit" label="Unit">
                    <select id="p-unit" className={fieldClass} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                        {['pcs', 'kg', 'box', 'bottle'].map((u) => (
                            <option key={u}>{u}</option>
                        ))}
                    </select>
                </FormField>
            </div>
            <FormField id="p-price" label="Sales price (BDT)" hint="Price per unit, before VAT.">
                <input
                    id="p-price"
                    inputMode="decimal"
                    className={cn(fieldClass, 'tabular-nums')}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d.]/g, '') })}
                    placeholder="0.00"
                />
            </FormField>
            <ChoiceGroup
                legend="Status"
                name="p-status"
                options={[
                    ['active', 'Active'],
                    ['inactive', 'Inactive'],
                ]}
                value={form.status}
                onChange={(status) => setForm({ ...form, status })}
                className="grid-cols-2"
            />
        </FormDialog>
    );
}

export function ProductsPage() {
    const [products, setProducts] = useState<Product[]>(PRODUCTS);
    const [filter, setFilter] = useState<Filter>('all');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [deleting, setDeleting] = useState<Product | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const t = window.setTimeout(() => setLoading(false), 800);
        return () => window.clearTimeout(t);
    }, []);

    const counts = useMemo(
        () => ({
            all: products.length,
            active: products.filter((p) => p.status === 'active').length,
            inactive: products.filter((p) => p.status === 'inactive').length,
            low: products.filter((p) => p.stock <= LOWEST_QUANTITY).length,
        }),
        [products],
    );

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((p) => {
            if (filter === 'active' && p.status !== 'active') return false;
            if (filter === 'inactive' && p.status !== 'inactive') return false;
            if (filter === 'low' && p.stock > LOWEST_QUANTITY) return false;
            return !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
        });
    }, [products, filter, search]);

    const pageRows = visible.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    function confirmDelete() {
        if (!deleting) return;
        // Business rule: items with stock or sales history cannot be deleted
        if (deleting.stock > 0) {
            setDeleting(null);
            toastError(`${deleting.name} still has stock, so it can't be deleted.`);
            return;
        }
        setBusy(true);
        window.setTimeout(() => {
            setProducts((list) => list.filter((p) => p.id !== deleting.id));
            toastSuccess(`${deleting.name} was deleted.`);
            setBusy(false);
            setDeleting(null);
        }, 800);
    }

    const columns: Column<Product>[] = [
        {
            key: 'name',
            header: 'Product',
            render: (p) => (
                <div className="min-w-0">
                    <p className="m-0 text-[15px] font-medium text-sb-text">{p.name}</p>
                    <p className="m-0 mt-0.5 text-[13px] text-sb-muted">
                        <span className="font-mono">{p.code}</span> · {[p.category, p.color, p.size].filter(Boolean).join(' · ')}
                    </p>
                </div>
            ),
        },
        { key: 'status', header: 'Status', render: (p) => <StatusPill status={p.status} /> },
        {
            key: 'stock',
            header: 'Stock',
            align: 'right',
            render: (p) => (
                <span className={cn(p.stock === 0 ? 'text-sb-danger-soft' : p.stock <= LOWEST_QUANTITY ? 'text-sb-brand-soft' : 'text-sb-text')}>
                    {formatCount(p.stock)} <span className="text-sb-muted">{p.unit}</span>
                </span>
            ),
        },
        { key: 'price', header: 'Sales price', align: 'right', render: (p) => formatMoney(p.salesPrice) },
        {
            key: 'actions',
            header: 'Actions',
            className: 'w-16 [&]:text-right',
            render: (p) => (
                <ActionsMenu
                    label={`Actions for ${p.name}`}
                    actions={[
                        { label: 'Edit', onSelect: () => toastSuccess(`Editing ${p.name} (demo).`) },
                        { label: 'Add stock', onSelect: () => toastSuccess(`New FIFO layer for ${p.name} (demo).`) },
                        {
                            label: p.status === 'active' ? 'Mark inactive' : 'Mark active',
                            onSelect: () =>
                                setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, status: x.status === 'active' ? 'inactive' : 'active' } : x))),
                        },
                        { label: 'Delete', danger: true, onSelect: () => setDeleting(p) },
                    ]}
                />
            ),
        },
    ];

    return (
        <AppShell
            title="Products"
            subtitle="Everything you sell, with live FIFO stock"
            actions={
                <button type="button" onClick={() => setAdding(true)} className={cn(primaryButtonClass, 'h-10')}>
                    Add product
                </button>
            }
        >
            <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <Tabs
                    label="Filter products"
                    value={filter}
                    onChange={(f) => {
                        setFilter(f);
                        setPage(1);
                    }}
                    tabs={[
                        { value: 'all', label: 'All', count: counts.all },
                        { value: 'active', label: 'Active', count: counts.active },
                        { value: 'inactive', label: 'Inactive', count: counts.inactive },
                        { value: 'low', label: 'Low stock', count: counts.low },
                    ]}
                />
                <form role="search" onSubmit={(e) => e.preventDefault()} className="w-full xl:w-72">
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search name or code…"
                        aria-label="Search products"
                        className={fieldClass}
                    />
                </form>
            </div>

            {loading ? (
                <TableSkeleton rows={6} cols={5} />
            ) : visible.length === 0 ? (
                search || filter !== 'all' ? (
                    <EmptyState
                        title="No products match these filters"
                        description={search ? `Nothing found for "${search}".` : 'Try another tab.'}
                        actionLabel="Clear filters"
                        onAction={() => {
                            setSearch('');
                            setFilter('all');
                        }}
                    />
                ) : (
                    <EmptyState title="No products yet" description="Add your first product, then add stock to start selling." actionLabel="Add product" onAction={() => setAdding(true)} />
                )
            ) : (
                <div className="border border-sb-border bg-sb-card">
                    <DataTable caption="Products" columns={columns} rows={pageRows} rowKey={(p) => p.id} />
                    <Pagination page={page} perPage={PER_PAGE} total={visible.length} noun="products" onPage={setPage} />
                </div>
            )}

            {adding ? (
                <NewProductDialog
                    onClose={() => setAdding(false)}
                    onCreated={(p) => {
                        setAdding(false);
                        setProducts((list) => [p, ...list]);
                        toastSuccess(`${p.name} added as ${p.code}.`);
                    }}
                />
            ) : null}

            <ConfirmDialog
                open={Boolean(deleting)}
                title="Delete product?"
                description={deleting ? `Delete "${deleting.name}" permanently? Products with stock or sales history can't be deleted.` : ''}
                confirmLabel="Delete"
                cancelLabel="Keep"
                danger
                busy={busy}
                onConfirm={confirmDelete}
                onCancel={() => setDeleting(null)}
            />
        </AppShell>
    );
}
