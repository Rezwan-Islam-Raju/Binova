import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import {
    ActionsMenu,
    Avatar,
    Card,
    CheckboxField,
    ChoiceGroup,
    ConfirmDialog,
    DataTable,
    dangerButtonClass,
    EmptyState,
    emptyOtp,
    ErrorState,
    eyebrowClass,
    fieldClass,
    FormDialog,
    FormError,
    FormField,
    inlineLinkClass,
    KpiCard,
    ListRow,
    MeterBar,
    MiniBarChart,
    OtpCodeInput,
    Pagination,
    PasswordInput,
    primaryButtonClass,
    SaveBar,
    SectionHeader,
    secondaryButtonClass,
    SegmentedControl,
    Skeleton,
    SkeletonText,
    StatusPill,
    SubmitButton,
    Tabs,
    textareaClass,
    toastError,
    toastSuccess,
    alertBrandClass,
    alertSuccessClass,
    type Column,
} from '@/components/ui';
import { INVOICES, SALES_TREND, type Invoice } from '@/data/mock';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

/* ---------- Color tokens: values for both dark and light ---------- */
const COLOR_GROUPS: { title: string; tokens: [string, string, string, string][] }[] = [
    {
        title: 'Surfaces',
        tokens: [
            ['bg', 'Page background', '#121110', '#e8e3db'],
            ['sidebar', 'Sidebar', '#161514', '#e3ddd4'],
            ['card', 'Cards, modals, menus', '#1b1a18', '#f3efe8'],
            ['elevated', 'Hover, raised rows', '#211f1c', '#f7f4ef'],
            ['input', 'Input fields', '#1b1a18', '#f7f4ef'],
        ],
    },
    {
        title: 'Text',
        tokens: [
            ['text', 'Primary text', '#e8e3db', '#121110'],
            ['text-soft', 'Secondary text', '#c6c0b6', '#3a3632'],
            ['muted', 'Hints, captions, labels', '#8f8980', '#5c574f'],
            ['muted-3', 'Placeholders', '#655f58', '#6b655d'],
            ['nav', 'Sidebar links', '#c6c0b6', '#3a3632'],
        ],
    },
    {
        title: 'Borders',
        tokens: [
            ['border-soft', 'Row dividers', '#242220', '#ddd7ce'],
            ['border', 'Card borders', '#2a2724', '#d4cec4'],
            ['border-mid', 'Stronger dividers', '#33302c', '#c9c2b6'],
            ['border-strong', 'Input borders', '#3d3934', '#b5aea2'],
            ['border-stronger', 'Emphasis', '#4a453f', '#8f8980'],
        ],
    },
    {
        title: 'Brand & status',
        tokens: [
            ['brand', 'Primary actions, active states', '#ff5c35', '#ff5c35'],
            ['brand-hover', 'Primary hover', '#e64a26', '#e64a26'],
            ['brand-soft', 'Focus ring, brand text', '#ff8f70', '#c24112'],
            ['success', 'Paid, active, restock', '#d8ee9f', '#4a6420'],
            ['danger', 'Unpaid, inactive, delete', '#c85c59', '#a83b38'],
            ['danger-soft', 'Error text', '#e08a88', '#a83b38'],
        ],
    },
];

const TYPE_SCALE: [string, string, string][] = [
    ['Display', 'font-display text-display font-semibold', 'Auth & landing hero · clamp(36–72px)'],
    ['H2', 'font-display text-h2 font-semibold', 'Section hero · clamp(28–56px)'],
    ['H3', 'font-display text-h3 font-semibold', 'Large titles · clamp(22–34px)'],
    ['KPI number', 'font-display text-[30px] leading-none font-semibold tracking-[-0.03em]', 'Manrope 600 · 30px'],
    ['Card heading', 'font-display text-[20px] font-semibold tracking-[-0.03em]', 'Manrope 600 · 20px'],
    ['Page title', 'font-display text-lg font-semibold tracking-tight', 'Header · Manrope 600 · 18px'],
    ['Body', 'text-[15px]', 'DM Sans 400 · 15px (row titles 500)'],
    ['Small', 'text-[13px] text-sb-muted', 'DM Sans · 13px · meta lines, hints'],
    ['Label / button', 'font-mono text-[12px] uppercase tracking-[0.06em]', 'DM Mono · 12px · uppercase · 0.06em'],
    ['Eyebrow', 'font-mono text-[11px] uppercase tracking-[0.06em] text-sb-muted', 'DM Mono · 11px · table headers, KPI labels'],
];

const SPACING: [string, string][] = [
    ['Page padding', 'px-4 py-5 → sm: px-6 py-6'],
    ['Card padding', 'px-4 py-4 → sm: px-5 (settings: p-4 → sm:p-6)'],
    ['Card header', 'px-5 py-3, border-bottom'],
    ['Row padding', 'px-5 py-3 (lists) · px-6 py-3.5 (tables)'],
    ['Grid gaps', 'gap-3 KPI cards · gap-6 sections · gap-4 form fields'],
    ['Control height', 'h-11 (44px) · auth h-12 (48px) · header buttons h-10'],
    ['Sidebar', '240px · collapsed 72px · header 64px (h-16)'],
    ['Modal', 'max-w-lg · p-5 → sm:p-6 · bottom sheet on mobile'],
    ['Corners', '0px everywhere. Only avatars are round.'],
];

const MOTION: [string, string][] = [
    ['Theme switch', 'background & color 200ms ease'],
    ['Sidebar collapse / mobile drawer', 'all 300ms ease-in-out (width, translate-x)'],
    ['Route change', '2px brand progress bar; no page fade'],
    ['Modal & menu open', 'no entrance animation; static overlay and panel'],
    ['Showcase intro', '16px reveal over 700ms ease-out'],
    ['Button loading', 'spinner + label change + 3px progress stripe 1.1s loop'],
    ['Skeletons', 'animate-pulse blocks shaped like the real content'],
    ['Charts & meters', 'bar width/height 500ms'],
    ['Hover', 'transition on color / border, no movement'],
    ['Reduce Motion', 'animation and transition durations reduced to 0.01ms'],
];

const SECTIONS = [
    ['colors', 'Colors'],
    ['type', 'Typography'],
    ['layout', 'Layout & spacing'],
    ['buttons', 'Buttons'],
    ['inputs', 'Inputs'],
    ['status', 'Status'],
    ['cards', 'Cards & KPIs'],
    ['nav', 'Tabs'],
    ['table', 'Table & list'],
    ['overlays', 'Modals & menus'],
    ['feedback', 'Toasts & alerts'],
    ['loading', 'Loading'],
    ['motion', 'Motion'],
    ['screens', 'Screens'],
] as const;

function Section({ id, title, sub, children }: { id: string; title: string; sub: string; children: ReactNode }) {
    return (
        <section id={id} className="scroll-mt-32 border-t border-sb-border pt-8">
            <p className={eyebrowClass}>{sub}</p>
            <h2 className="m-0 mt-2 font-display text-[28px] font-semibold tracking-[-0.03em] text-sb-text">{title}</h2>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function Swatch({ token, use, dark, light }: { token: string; use: string; dark: string; light: string }) {
    return (
        <div className="flex items-center gap-3 border border-sb-border-soft p-2.5">
            <span className="h-11 w-11 shrink-0 border border-sb-border-strong" style={{ background: `var(--sb-${token})` }} aria-hidden />
            <div className="min-w-0">
                <p className="m-0 truncate font-mono text-[12px] text-sb-text">sb-{token}</p>
                <p className="m-0 truncate text-[13px] text-sb-muted">{use}</p>
                <p className="m-0 font-mono text-[11px] text-sb-muted-2">
                    {dark} · {light}
                </p>
            </div>
        </div>
    );
}

export function DesignSystemPage() {
    const [tab, setTab] = useState<'all' | 'paid' | 'due'>('all');
    const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
    const [check, setCheck] = useState(true);
    const [invoiceType, setInvoiceType] = useState('standard');
    const [otp, setOtp] = useState(emptyOtp(4));
    const [busyDemo, setBusyDemo] = useState(false);
    const [dialog, setDialog] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [page, setPage] = useState(1);
    const [dirty, setDirty] = useState(true);

    const columns: Column<Invoice>[] = [
        {
            key: 'no',
            header: 'Invoice',
            render: (r) => (
                <div>
                    <p className="m-0 text-[15px] font-medium">{r.customer}</p>
                    <p className="m-0 mt-0.5 font-mono text-[13px] text-sb-muted">{r.no}</p>
                </div>
            ),
        },
        { key: 'date', header: 'Date', render: (r) => <span className="text-sb-muted">{formatDate(r.date)}</span> },
        { key: 'status', header: 'Payment', render: (r) => <StatusPill status={r.status === 'draft' ? 'draft' : r.paymentStatus} /> },
        { key: 'total', header: 'Grand total', align: 'right', render: (r) => formatMoney(r.grandTotal) },
        { key: 'due', header: 'Due', align: 'right', render: (r) => <span className={r.due ? 'text-sb-danger-soft' : 'text-sb-muted'}>{formatMoney(r.due)}</span> },
        {
            key: 'a',
            header: 'Actions',
            render: (r) => (
                <ActionsMenu
                    label={`Actions for ${r.no}`}
                    actions={[
                        { label: 'View', onSelect: () => toastSuccess(`Opening ${r.no}`) },
                        { label: 'Take payment', onSelect: () => toastSuccess('Payment dialog (demo)') },
                        { label: 'Download PDF', onSelect: () => toastSuccess('PDF ready (demo)') },
                        { label: 'Delete', danger: true, onSelect: () => setConfirm(true) },
                    ]}
                />
            ),
        },
    ];

    return (
        <AppShell title="Design system" subtitle="Binova · tokens, components, patterns">
            <div className="mx-auto max-w-6xl">
                <div className="animate-reveal border border-sb-border bg-sb-card px-5 py-8 sm:px-8 sm:py-10">
                    <p className={eyebrowClass}>Binova front-end</p>
                    <h1 className="m-0 mt-3 font-display text-h2 font-semibold text-sb-text">One look for every screen.</h1>
                    <p className="m-0 mt-4 max-w-2xl text-lede text-sb-muted">
                        Editorial and sharp: warm near-black and cream surfaces, one orange accent, square corners, Manrope headings, DM Sans text and
                        uppercase DM Mono labels. Switch the theme from the header to check both modes.
                    </p>
                </div>

                <nav aria-label="Sections" className="sticky top-16 z-20 -mx-4 mt-6 flex gap-x-1 overflow-x-auto border-b border-sb-border bg-sb-bg px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
                    {SECTIONS.map(([id, label]) => (
                        <a key={id} href={`#${id}`} className="flex h-11 shrink-0 items-center px-2.5 font-mono text-[12px] tracking-[0.06em] text-sb-nav uppercase transition hover:text-sb-text">
                            {label}
                        </a>
                    ))}
                </nav>

                <div className="space-y-12 py-8">
                    {/* ---------- Colors ---------- */}
                    <Section id="colors" title="Colors" sub="Foundations · tokens">
                        <p className="m-0 mb-5 max-w-3xl text-[15px] text-sb-muted">
                            Use Tailwind classes like <code className="font-mono text-sb-text">bg-sb-card</code>, <code className="font-mono text-sb-text">text-sb-muted</code>,{' '}
                            <code className="font-mono text-sb-text">border-sb-border</code>. Each token has a dark and a light value; the swatch shows the current theme.
                            Text on orange is always ink <code className="font-mono text-sb-text">#121110</code>.
                        </p>
                        <div className="grid gap-6 lg:grid-cols-2">
                            {COLOR_GROUPS.map((g) => (
                                <div key={g.title}>
                                    <h3 className="m-0 mb-3 font-display text-[18px] font-semibold text-sb-text">{g.title}</h3>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {g.tokens.map(([token, use, dark, light]) => (
                                            <Swatch key={token} token={token} use={use} dark={dark} light={light} />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-6 grid gap-2 sm:grid-cols-3">
                            <div className="border border-sb-success-border bg-sb-success-bg px-4 py-3 text-[14px] text-sb-success">success-bg + success-border</div>
                            <div className="border border-sb-danger-border bg-sb-danger-bg px-4 py-3 text-[14px] text-sb-danger-soft">danger-bg + danger-border</div>
                            <div className="border border-sb-brand-border bg-sb-brand-bg px-4 py-3 text-[14px] text-sb-brand-tint-text">brand-bg + brand-border</div>
                        </div>
                    </Section>

                    {/* ---------- Typography ---------- */}
                    <Section id="type" title="Typography" sub="Manrope · DM Sans · DM Mono">
                        <div className="divide-y divide-sb-border-soft border border-sb-border bg-sb-card">
                            {TYPE_SCALE.map(([name, cls, spec]) => (
                                <div key={name} className="grid gap-2 px-5 py-4 md:grid-cols-[10rem_minmax(0,1fr)_16rem] md:items-baseline">
                                    <p className={eyebrowClass}>{name}</p>
                                    <p className={cn('m-0 text-sb-text', cls)}>Stock that adds up</p>
                                    <p className="m-0 font-mono text-[11px] text-sb-muted">{spec}</p>
                                </div>
                            ))}
                        </div>
                        <p className="m-0 mt-3 text-[13px] text-sb-muted">Numbers in tables and KPIs use tabular figures (<code className="font-mono">tabular-nums</code>) so columns line up.</p>
                    </Section>

                    {/* ---------- Layout ---------- */}
                    <Section id="layout" title="Layout & spacing" sub="Grid · padding · margins">
                        <div className="grid gap-6 lg:grid-cols-2">
                            <dl className="m-0 divide-y divide-sb-border-soft border border-sb-border bg-sb-card">
                                {SPACING.map(([k, v]) => (
                                    <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-5 py-3">
                                        <dt className="text-[15px] text-sb-text">{k}</dt>
                                        <dd className="m-0 font-mono text-[12px] text-sb-muted">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                            <div className="border border-sb-border bg-sb-card p-4" aria-label="App layout diagram">
                                <div className="grid h-64 grid-cols-[4.5rem_1fr] border border-sb-border-strong">
                                    <div className="border-r border-sb-border-strong bg-sb-sidebar p-2">
                                        <div className="h-6 border-b border-sb-border" />
                                        <div className="mt-2 space-y-1.5">
                                            <div className="h-2 border-l-2 border-sb-brand bg-sb-border-soft" />
                                            {Array.from({ length: 6 }).map((_, i) => (
                                                <div key={i} className="h-2 bg-sb-border-soft" />
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex flex-col">
                                        <div className="flex h-8 items-center justify-between border-b border-sb-border-strong px-2">
                                            <div className="h-2 w-16 bg-sb-border-strong" />
                                            <div className="h-4 w-4 rounded-full bg-sb-border-strong" />
                                        </div>
                                        <div className="grid flex-1 content-start gap-2 p-2">
                                            <div className="grid grid-cols-4 gap-1.5">
                                                {Array.from({ length: 4 }).map((_, i) => (
                                                    <div key={i} className="h-8 border border-sb-border" />
                                                ))}
                                            </div>
                                            <div className="h-24 border border-sb-border" />
                                        </div>
                                    </div>
                                </div>
                                <p className="m-0 mt-3 text-[13px] text-sb-muted">Sidebar 240px · header 64px · content max-w-6xl · cards share one 1px border.</p>
                            </div>
                        </div>
                    </Section>

                    {/* ---------- Buttons ---------- */}
                    <Section id="buttons" title="Buttons" sub="DM Mono · uppercase · 44px tall · square">
                        <div className="flex flex-wrap items-center gap-3">
                            <button type="button" className={primaryButtonClass}>
                                Primary
                            </button>
                            <button type="button" className={secondaryButtonClass}>
                                Secondary
                            </button>
                            <button type="button" className={dangerButtonClass}>
                                Delete
                            </button>
                            <button type="button" className={inlineLinkClass}>
                                Inline link
                            </button>
                            <button type="button" disabled className={primaryButtonClass}>
                                Disabled
                            </button>
                            <SubmitButton
                                type="button"
                                processing={busyDemo}
                                processingLabel="Saving…"
                                className={primaryButtonClass}
                                onClick={() => {
                                    setBusyDemo(true);
                                    window.setTimeout(() => setBusyDemo(false), 2400);
                                }}
                            >
                                Click: loading state
                            </SubmitButton>
                        </div>
                        <p className="m-0 mt-3 text-[13px] text-sb-muted">One primary button per area. Header actions use h-10; forms use h-11, auth forms h-12 full width.</p>
                    </Section>

                    {/* ---------- Inputs ---------- */}
                    <Section id="inputs" title="Inputs" sub="Labels in DM Mono · inputs in DM Sans">
                        <div className="grid gap-5 lg:grid-cols-2">
                            <Card className="grid gap-4 p-5">
                                <FormField id="ds-name" label="Product name" hint="Shown on invoices.">
                                    <input id="ds-name" className={fieldClass} placeholder="Cotton T-Shirt" />
                                </FormField>
                                <FormField id="ds-price" label="Sales price" error="Sales price must be 0 or more.">
                                    <input id="ds-price" aria-invalid="true" className={cn(fieldClass, 'tabular-nums')} defaultValue="-20" />
                                </FormField>
                                <FormField id="ds-cat" label="Category">
                                    <select id="ds-cat" className={fieldClass} defaultValue="Grocery">
                                        <option>Apparel</option>
                                        <option>Grocery</option>
                                    </select>
                                </FormField>
                                <FormField id="ds-note" label="Note">
                                    <textarea id="ds-note" rows={3} className={textareaClass} placeholder="Optional note for this expense" />
                                </FormField>
                                <FormField id="ds-disabled" label="Email (can't change)">
                                    <input id="ds-disabled" className={fieldClass} disabled defaultValue="admin@binova.app" />
                                </FormField>
                            </Card>
                            <Card className="grid content-start gap-4 p-5">
                                <FormField id="ds-pass" label="Password">
                                    <PasswordInput id="ds-pass" defaultValue="binova123" />
                                </FormField>
                                <input type="search" aria-label="Search" placeholder="Search name or code…" className={fieldClass} />
                                <ChoiceGroup
                                    legend="Invoice type"
                                    name="ds-invoice-type"
                                    options={[
                                        ['standard', 'Standard'],
                                        ['thermal', 'Thermal'],
                                    ]}
                                    value={invoiceType}
                                    onChange={setInvoiceType}
                                    className="grid-cols-2"
                                />
                                <CheckboxField checked={check} onChange={setCheck} label="Active" hint="Inactive products can't be sold." />
                                <OtpCodeInput digits={otp} onChange={setOtp} id="ds-otp" />
                            </Card>
                        </div>
                    </Section>

                    {/* ---------- Status ---------- */}
                    <Section id="status" title="Status" sub="Pills · avatars · meters">
                        <div className="grid gap-5 lg:grid-cols-2">
                            <Card className="p-5">
                                <p className={cn(eyebrowClass, 'mb-3')}>Every Binova status</p>
                                <div className="flex flex-wrap gap-2">
                                    {['paid', 'partial', 'unpaid', 'settled', 'draft', 'completed', 'returned', 'active', 'inactive', 'restock', 'wastage', 'low_stock', 'out_of_stock', 'admin', 'manager', 'salesman'].map((s) => (
                                        <StatusPill key={s} status={s} />
                                    ))}
                                </div>
                                <p className="m-0 mt-3 text-[13px] text-sb-muted">Colour never works alone: the word is always inside the pill.</p>
                            </Card>
                            <Card className="space-y-4 p-5">
                                <div className="flex items-center gap-3">
                                    <Avatar name="Rakib Hasan" className="h-10 w-10 text-[12px]" />
                                    <Avatar name="Sumaiya Rahman" />
                                    <Avatar name="Tanvir" className="h-7 w-7 text-[10px]" />
                                </div>
                                <div>
                                    <p className="m-0 mb-1.5 flex justify-between text-[14px]">
                                        <span>Soybean Oil 5L</span>
                                        <span className="text-sb-muted tabular-nums">4 / 10</span>
                                    </p>
                                    <MeterBar value={4} max={10} />
                                </div>
                                <div>
                                    <p className="m-0 mb-1.5 flex justify-between text-[14px]">
                                        <span>Gel Pen (Box)</span>
                                        <span className="text-sb-muted tabular-nums">0 / 10</span>
                                    </p>
                                    <MeterBar value={0.2} max={10} tone="danger" />
                                </div>
                            </Card>
                        </div>
                    </Section>

                    {/* ---------- Cards ---------- */}
                    <Section id="cards" title="Cards & KPIs" sub="1px border · no shadow · no radius">
                        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                            <KpiCard label="Sales" value={formatMoney(118600)} hint="This week" trend="↑ 12% vs last week" trendTone="up" />
                            <KpiCard label="Profit (FIFO)" value={formatMoney(27940)} hint="Sales − COGS" />
                            <KpiCard label="Customer due" value={formatMoney(33760)} hint="Still to collect" trend="↓ 4% vs last week" trendTone="down" />
                            <KpiCard label="Low stock" value="5" hint="At or below 10 units" />
                        </div>
                        <Card className="mt-4">
                            <SectionHeader title="Sales per day" sub="Card with header, link and chart">
                                <a href="#cards" className={cn(inlineLinkClass, 'inline-flex h-11 items-center')}>
                                    Report
                                </a>
                            </SectionHeader>
                            <div className="p-5">
                                <MiniBarChart points={SALES_TREND} />
                            </div>
                        </Card>
                    </Section>

                    {/* ---------- Tabs ---------- */}
                    <Section id="nav" title="Tabs & segmented control" sub="Underline tabs filter · filled segments pick a period">
                        <Card className="space-y-5 p-5">
                            <Tabs
                                label="Invoice filter"
                                value={tab}
                                onChange={setTab}
                                tabs={[
                                    { value: 'all', label: 'All', count: 42 },
                                    { value: 'paid', label: 'Paid', count: 31 },
                                    { value: 'due', label: 'Due', count: 11 },
                                ]}
                            />
                            <SegmentedControl
                                label="Period"
                                value={period}
                                onChange={setPeriod}
                                options={[
                                    { value: 'today', label: 'Today' },
                                    { value: 'week', label: 'This week' },
                                    { value: 'month', label: 'This month' },
                                ]}
                            />
                        </Card>
                    </Section>

                    {/* ---------- Tables & lists ---------- */}
                    <Section id="table" title="Table & list" sub="Mono headers · soft dividers · right-aligned money">
                        <div className="border border-sb-border bg-sb-card">
                            <DataTable caption="Invoices" columns={columns} rows={INVOICES} rowKey={(r) => r.id} />
                            <Pagination page={page} perPage={5} total={42} noun="invoices" onPage={setPage} />
                        </div>
                        <Card className="mt-4">
                            <SectionHeader title="Customers with due" sub="Compact list rows" />
                            <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
                                <ListRow title="Hasan Enterprise" meta="01711-000111" end={<span className="font-display text-[18px] font-semibold tabular-nums">{formatMoney(24600)}</span>} />
                                <ListRow title="Karim Store" meta="01819-222333" end={<span className="font-display text-[18px] font-semibold tabular-nums">{formatMoney(6400)}</span>} />
                            </ul>
                        </Card>
                    </Section>

                    {/* ---------- Modals ---------- */}
                    <Section id="overlays" title="Modals & menus" sub="Dark overlay · bottom sheet on mobile · Esc closes">
                        <div className="flex flex-wrap items-center gap-3">
                            <button type="button" className={primaryButtonClass} onClick={() => setDialog(true)}>
                                Open form dialog
                            </button>
                            <button type="button" className={secondaryButtonClass} onClick={() => setConfirm(true)}>
                                Open confirm dialog
                            </button>
                            <ActionsMenu
                                label="Example actions"
                                actions={[
                                    { label: 'Edit', onSelect: () => toastSuccess('Edit') },
                                    { label: 'Add stock', onSelect: () => toastSuccess('Add stock') },
                                    { label: 'Delete', danger: true, onSelect: () => setConfirm(true) },
                                ]}
                            />
                        </div>
                    </Section>

                    {/* ---------- Feedback ---------- */}
                    <Section id="feedback" title="Toasts & alerts" sub="Bottom-centre toasts · inline alerts in forms">
                        <div className="flex flex-wrap gap-3">
                            <button type="button" className={secondaryButtonClass} onClick={() => toastSuccess('Payment of ৳6,400 saved.')}>
                                Success toast
                            </button>
                            <button type="button" className={secondaryButtonClass} onClick={() => toastError("This product has stock, so it can't be deleted.")}>
                                Error toast
                            </button>
                        </div>
                        <div className="mt-4 grid gap-3 lg:grid-cols-3">
                            <FormError message="Enter a valid email address." />
                            <p className={alertSuccessClass}>Code sent. Check your inbox.</p>
                            <div className={alertBrandClass}>
                                <p className="m-0 font-medium">Set up your business first</p>
                                <p className="m-0 mt-1 text-sb-muted">VAT and currency come from business settings.</p>
                            </div>
                        </div>
                        <div className="mt-4 grid gap-3 lg:grid-cols-2">
                            <EmptyState title="No expenses yet" description="Add your first expense to see it in reports." actionLabel="Add expense" onAction={() => toastSuccess('Add expense')} />
                            <ErrorState message="Could not load your invoices." onRetry={() => toastSuccess('Retrying…')} />
                        </div>
                    </Section>

                    {/* ---------- Loading ---------- */}
                    <Section id="loading" title="Loading" sub="Skeletons match the real shape">
                        <div className="grid gap-4 lg:grid-cols-3">
                            <div className="space-y-3 border border-sb-border bg-sb-card px-5 py-4">
                                <SkeletonText className="h-3 w-24" />
                                <SkeletonText className="h-7 w-20" />
                                <SkeletonText className="h-3 w-28" />
                            </div>
                            <div className="space-y-3 border border-sb-border bg-sb-card p-5">
                                <Skeleton className="h-14 w-full" />
                                <Skeleton className="h-14 w-full" />
                            </div>
                            <div className="flex items-center gap-3 border border-sb-border bg-sb-card p-5">
                                <Skeleton className="h-10 w-10 rounded-full" />
                                <div className="flex-1 space-y-2">
                                    <SkeletonText className="h-4 w-40" />
                                    <SkeletonText className="h-3 w-24" />
                                </div>
                            </div>
                        </div>
                        <p className="m-0 mt-3 text-[13px] text-sb-muted">
                            Page changes show a 2px orange bar at the very top — open another screen from the sidebar to see it.
                        </p>
                    </Section>

                    {/* ---------- Motion ---------- */}
                    <Section id="motion" title="Motion" sub="Short, calm, never bouncy">
                        <dl className="m-0 divide-y divide-sb-border-soft border border-sb-border bg-sb-card">
                            {MOTION.map(([k, v]) => (
                                <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-5 py-3">
                                    <dt className="text-[15px] text-sb-text">{k}</dt>
                                    <dd className="m-0 font-mono text-[12px] text-sb-muted">{v}</dd>
                                </div>
                            ))}
                        </dl>
                    </Section>

                    {/* ---------- Screens ---------- */}
                    <Section id="screens" title="Screens" sub="Patterns put together">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {[
                                ['/login', 'Sign in', 'Split auth layout, password show/hide, loading button'],
                                ['/register', 'Create account', 'Name, email, password with live hint'],
                                ['/forgot-password', 'Forgot password', 'Email → 4-digit OTP → new password, resend cooldown'],
                                ['/app/dashboard', 'Dashboard', 'Period picker, KPIs, chart, low stock, recent lists'],
                                ['/app/products', 'Products', 'Tabs, search, table, menu, add dialog, delete rule'],
                                ['/app/users', 'Users & roles', 'Member list, roles card, deactivate confirm'],
                            ].map(([to, title, desc]) => (
                                <Link key={to} to={to} className="block border border-sb-border bg-sb-card px-4 py-4 transition hover:border-sb-text/40 hover:bg-sb-elevated">
                                    <p className="m-0 text-[15px] font-medium text-sb-text">{title}</p>
                                    <p className="m-0 mt-1 text-[13px] text-sb-muted">{desc}</p>
                                    <p className="m-0 mt-3 font-mono text-[12px] tracking-[0.06em] text-sb-text uppercase underline decoration-sb-brand decoration-2 underline-offset-4">Open</p>
                                </Link>
                            ))}
                        </div>
                    </Section>

                    <SaveBar dirty={dirty} saving={false} onDiscard={() => setDirty(false)} submitLabel="Save settings" idleMessage="Save bar sticks to the bottom of long forms." />
                </div>
            </div>

            {dialog ? (
                <FormDialog
                    title="Record a payment"
                    description="INV-1041 · Karim Store · Due ৳6,400.00"
                    busy={false}
                    error={null}
                    submitLabel="Save payment"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setDialog(false);
                        toastSuccess('Payment saved.');
                    }}
                    onClose={() => setDialog(false)}
                >
                    <FormField id="pay-amount" label="Amount">
                        <input id="pay-amount" className={cn(fieldClass, 'tabular-nums')} defaultValue="6400.00" />
                    </FormField>
                    <ChoiceGroup
                        legend="Method"
                        name="pay-method"
                        options={[
                            ['cash', 'Cash'],
                            ['bkash', 'bKash'],
                            ['card', 'Card'],
                        ]}
                        value="cash"
                        onChange={() => undefined}
                        className="grid-cols-3"
                    />
                </FormDialog>
            ) : null}

            <ConfirmDialog
                open={confirm}
                title="Delete invoice?"
                description="Draft invoices can be deleted. Completed invoices stay in your records."
                confirmLabel="Delete"
                cancelLabel="Keep"
                danger
                onConfirm={() => {
                    setConfirm(false);
                    toastSuccess('Invoice deleted.');
                }}
                onCancel={() => setConfirm(false)}
            />
        </AppShell>
    );
}
