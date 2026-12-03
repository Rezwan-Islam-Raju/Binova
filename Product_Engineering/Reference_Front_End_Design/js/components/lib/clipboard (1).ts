import { toastError, toastSuccess } from './toast';

export async function copyLink(url: string, done: string) {
    try {
        await navigator.clipboard.writeText(url);
        toastSuccess(done);
    } catch {
        toastError(`Could not copy. Your link is ${url}`);
    }
}
