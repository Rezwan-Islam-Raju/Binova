import { useInViewOnce } from '@/components/landing/use-in-view';
import { cn } from '@/lib/utils';
import { landingRevealBase, landingRevealVisible } from '@/pages/landing/styles';

export function useLandingReveal<T extends HTMLElement = HTMLDivElement>(rootMargin = '0px 0px -10% 0px', threshold = 0.18) {
    const { ref, inView } = useInViewOnce<T>(rootMargin, threshold);

    return {
        ref,
        inView,
        className: cn(landingRevealBase, inView && landingRevealVisible),
    };
}
