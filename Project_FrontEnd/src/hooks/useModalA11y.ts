import { useEffect } from 'react';

type Options = { busy?: boolean; lockScroll?: boolean };

/** মোডাল খোলা থাকলে: Esc চাপলে বন্ধ (কাজ চলাকালীন না), আর পেছনের পেজ স্ক্রল বন্ধ */
export function useModalA11y(open: boolean, onClose: () => void, { busy = false, lockScroll = true }: Options = {}) {
    useEffect(() => {
        if (!open) return;

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && !busy) onClose();
        }

        document.addEventListener('keydown', onKeyDown);
        const previousOverflow = document.body.style.overflow;
        if (lockScroll) document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            if (lockScroll) document.body.style.overflow = previousOverflow;
        };
    }, [open, onClose, busy, lockScroll]);
}
