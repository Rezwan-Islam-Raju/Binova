import { useEffect, type RefObject } from 'react';

/** ড্রপডাউন / মেনু: বাইরে ক্লিক করলে বা Esc চাপলে বন্ধ */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onDismiss: () => void) {
    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: MouseEvent) {
            if (!ref.current?.contains(event.target as Node)) onDismiss();
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') onDismiss();
        }
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [ref, open, onDismiss]);
}
