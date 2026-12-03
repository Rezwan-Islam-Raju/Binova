import { cn } from '@/lib/utils';
import { fieldLabelClass } from './styles';

export function ChoiceGroup({
    legend,
    name,
    options,
    value,
    onChange,
    className,
}: {
    legend: string;
    name: string;
    options: [string, string][];
    value: string;
    onChange: (value: string) => void;
    className: string;
}) {
    return (
        <fieldset className="m-0 border-0 p-0">
            <legend className={fieldLabelClass}>{legend}</legend>
            <div className={cn('grid gap-2', className)}>
                {options.map(([key, label]) => (
                    <label
                        key={key}
                        className="border-hj-border-strong text-hj-text has-checked:border-hj-brand has-checked:bg-hj-brand-soft-bg has-focus-visible:ring-hj-brand flex h-11 cursor-pointer items-center justify-center border px-2 text-center has-focus-visible:ring-2"
                    >
                        <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
                        {label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
