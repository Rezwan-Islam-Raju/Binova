import { Toaster } from 'sonner';

export function ToastHost() {
  return (
    <Toaster
      position="bottom-center"
      richColors={false}
      closeButton
      toastOptions={{
        duration: 4200,
        classNames: {
          toast:
            'rounded-none border px-4 py-3 font-mono text-xs uppercase tracking-[0.04em] shadow-none',
          error:
            '!border-[color:var(--hj-danger-border)] !bg-[color:var(--hj-danger-bg)] !text-[color:var(--hj-danger-soft)]',
          success:
            '!border-[color:var(--hj-success-border)] !bg-[color:var(--hj-success-bg)] !text-[color:var(--hj-success)]',
          title: 'font-medium',
          closeButton:
            '!border-[color:var(--hj-border)] !bg-[color:var(--hj-elevated)] !text-[color:var(--hj-muted)]',
        },
      }}
    />
  );
}
