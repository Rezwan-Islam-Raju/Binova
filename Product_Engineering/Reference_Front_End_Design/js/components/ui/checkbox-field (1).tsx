export function CheckboxField({
    checked,
    onChange,
    label,
    hint,
}: {
    checked: boolean;
    onChange: (value: boolean) => void;
    label: string;
    hint?: string;
}) {
    return (
        <label className="flex cursor-pointer items-start gap-3 py-2">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-hj-brand mt-1 size-4 shrink-0" />
            <span className="text-hj-text font-sans text-[14px] tracking-normal normal-case">
                {label}
                {hint ? <span className="text-hj-muted block text-[13px]">{hint}</span> : null}
            </span>
        </label>
    );
}
