import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Button } from '../components/ui/Button';
import { ERRORS } from '../content/copy';

/**
 * Calm error panel for a failed route or lazy chunk, with a reload button. Clears itself when the
 * location changes. role=alert so assistive tech announces it.
 */
export function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary
      resetKey={pathname}
      onError={(e) => {
        if (import.meta.env.DEV) console.error(e);
      }}
      fallback={() => (
        <section
          role="alert"
          className="mx-auto flex min-h-[60svh] max-w-content flex-col items-start justify-center gap-6 px-margin"
        >
          <h1 className="max-w-[18ch] font-display text-display-m font-light">
            {ERRORS.routeTitle}
          </h1>
          <p className="max-w-[48ch] text-body-l text-mist">{ERRORS.routeBody}</p>
          <Button variant="ghost" onClick={() => window.location.reload()}>
            {ERRORS.reload}
          </Button>
        </section>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
