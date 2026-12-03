import { toast as sonnerToast } from 'sonner';

type ToastKind = 'error' | 'success';

export function toast(message: string, kind: ToastKind = 'error'): void {
  if (kind === 'success') {
    sonnerToast.success(message, { id: `success:${message}` });
    return;
  }

  sonnerToast.error(message, { id: `error:${message}` });
}

export function toastError(message: string): void {
  toast(message, 'error');
}

export function toastSuccess(message: string): void {
  toast(message, 'success');
}
