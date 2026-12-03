import { useEffect, useRef, useState } from 'react';

export function useInViewOnce<T extends HTMLElement>(rootMargin = '0px 0px -12% 0px', threshold = 0.2) {
    const ref = useRef<T | null>(null);
    const [inView, setInView] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || inView) return;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setInView(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            {
                root: null,
                rootMargin,
                threshold,
            },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [inView, rootMargin, threshold]);

    return { ref, inView };
}
