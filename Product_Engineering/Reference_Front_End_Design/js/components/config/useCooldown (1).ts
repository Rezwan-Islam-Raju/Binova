import { useEffect, useState } from 'react';

export function useCooldown(seconds: number) {
    const [left, setLeft] = useState(seconds);

    useEffect(() => {
        if (left <= 0) return;
        const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [left]);

    return { left, restart: () => setLeft(seconds) };
}
