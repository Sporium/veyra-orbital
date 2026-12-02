import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export interface InViewOptions {
  /** Stay true after the first intersection (reveals). Default true. */
  once?: boolean;
  /** Default: the element's top crosses 70% of the viewport height (design-v3 poster/reveal trigger). */
  rootMargin?: string;
  threshold?: number;
}

/**
 * `const [ref, inView] = useInView<HTMLDivElement>()`. Without IntersectionObserver (old browsers,
 * jsdom) it reports true so content is never stuck hidden.
 */
export function useInView<T extends Element>({
  once = true,
  rootMargin = '0px 0px -30% 0px',
  threshold = 0,
}: InViewOptions = {}): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  // Without IntersectionObserver there is nothing to wait for.
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setInView(true);
            if (once) io.disconnect();
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, rootMargin, threshold]);

  return [ref, inView];
}
