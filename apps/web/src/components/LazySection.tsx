import { Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { afterLoadIdle } from '../lib/fx/load-fx';

/**
 * Mounts `children` (usually a lazyWithRetry component) once the placeholder is within
 * `margin` of the viewport, or after load + idle, whichever comes first. The placeholder
 * `fallback` must reserve the section's final height so CLS stays 0.
 */
export function LazySection({
  fallback,
  children,
  margin = '150% 0px',
}: {
  fallback: ReactNode;
  children: ReactNode;
  margin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (on) return;
    const el = ref.current;
    const cancelIdle = afterLoadIdle(() => setOn(true));
    let io: IntersectionObserver | undefined;
    if (el) {
      io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setOn(true), {
        rootMargin: margin,
      });
      io.observe(el);
    }
    return () => {
      cancelIdle();
      io?.disconnect();
    };
  }, [on, margin]);

  return on ? <Suspense fallback={fallback}>{children}</Suspense> : <div ref={ref}>{fallback}</div>;
}
