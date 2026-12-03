import { cn } from '@/lib/utils';
import { secondaryButtonClass } from './styles';
import { SubmitButton } from './submit-button';

const primaryClass =
  'h-11 flex-1 rounded-none bg-hj-brand px-5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover disabled:opacity-60 sm:flex-none';

export function SaveBar({
  dirty,
  saving,
  onDiscard,
  submitLabel,
  idleMessage,
}: {
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
  submitLabel: string;
  idleMessage?: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-hj-border bg-hj-card/95 px-4 py-3 backdrop-blur short:py-2 sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 hidden text-[13px] text-hj-muted sm:block">
          {dirty ? 'You have unsaved changes' : idleMessage}
        </p>
        <div className="flex w-full gap-2.5 sm:w-auto">
          {dirty ? (
            <button type="button" onClick={onDiscard} className={cn(secondaryButtonClass, 'flex-1 sm:flex-none')}>
              Discard
            </button>
          ) : null}
          <SubmitButton processing={saving} processingLabel="Saving…" className={primaryClass}>
            {submitLabel}
          </SubmitButton>
        </div>
      </div>
    </div>
  );
}
