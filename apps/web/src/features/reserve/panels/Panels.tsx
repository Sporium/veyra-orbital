import { useEffect, useState, type ReactNode } from 'react';
import { CABINS } from '@veyra/shared';
import { Button } from '../../../components/ui/Button';
import type { SubmitOutcome } from '../state/submit';
import { formatDate } from '../state/format';
import { CONTACT } from '../../../content/site';

function Panel({
  title,
  children,
  actions,
}: {
  title: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div role="alert" className="rounded-input border border-line-strong bg-deep p-6 md:p-8">
      <h2 className="font-display text-title font-light text-bone">{title}</h2>
      {children ? <div className="mt-2 text-small text-mist">{children}</div> : null}
      <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
    </div>
  );
}

function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(id);
  }, [seconds]);
  return left;
}

function RateLimited({ seconds, onRetry }: { seconds: number; onRetry: () => void }) {
  // Keyed by `seconds` in OutcomePanel, so a new limit restarts the countdown.
  const left = useCountdown(seconds);
  return (
    <Panel
      title="Too many attempts"
      actions={
        <Button onClick={onRetry} disabled={left > 0}>
          {left > 0 ? `Try again in ${left}s` : 'Try again'}
        </Button>
      }
    >
      Take a breath. You can try again shortly.
    </Panel>
  );
}

export interface PanelActions {
  retry: () => void;
  goto: (step: 1 | 2 | 3) => void;
  keepExisting: () => void;
}

/** The calm error panels of the review step, one per definitive or unknown outcome. */
export function OutcomePanel({
  outcome,
  actions,
}: {
  outcome: SubmitOutcome;
  actions: PanelActions;
}) {
  switch (outcome.kind) {
    case 'sold_out':
      return (
        <Panel
          title="That cabin just sold out"
          actions={<Button onClick={() => actions.goto(2)}>Choose another cabin</Button>}
        >
          Availability has been refreshed. Your details are kept.
        </Panel>
      );
    case 'duplicate':
      return (
        <Panel
          title="You already hold a seat on this departure"
          actions={
            <>
              <Button onClick={() => actions.goto(1)}>Choose another departure</Button>
              <Button variant="ghost" onClick={() => actions.goto(3)}>
                Change my email
              </Button>
            </>
          }
        >
          A seat is already held for this email on that date.
        </Panel>
      );
    case 'already_held': {
      const e = outcome.existing;
      const subject = encodeURIComponent(`Change reservation ${e.reference}`);
      return (
        <Panel
          title={`You already hold seat ${e.reference}`}
          actions={
            <>
              <Button onClick={actions.keepExisting}>Keep this reservation</Button>
              <a
                className="inline-flex min-h-11 items-center px-2 text-small text-mist underline underline-offset-4 hover:text-bone"
                href={`mailto:${CONTACT.reservations}?subject=${subject}`}
              >
                Contact a specialist to change it
              </a>
            </>
          }
        >
          {CABINS[e.cabin].name}, {formatDate(e.launchDate)}. A second seat was not created.
        </Panel>
      );
    }
    case 'rate_limited':
      return (
        <RateLimited
          key={outcome.retryAfterSeconds}
          seconds={outcome.retryAfterSeconds}
          onRetry={actions.retry}
        />
      );
    case 'unknown':
      return (
        <Panel
          title="We could not confirm your reservation"
          actions={<Button onClick={actions.retry}>Retry</Button>}
        >
          The connection dropped. Retrying uses the same request, so you will not be booked twice.
        </Panel>
      );
    case 'departure_unavailable':
      return (
        <Panel
          title={
            outcome.closed ? 'This departure has closed' : 'That departure is no longer available'
          }
          actions={<Button onClick={() => actions.goto(1)}>Choose another departure</Button>}
        />
      );
    case 'rejected':
      return (
        <Panel
          title="Something went wrong"
          actions={<Button onClick={actions.retry}>Try again</Button>}
        >
          {outcome.error.message}
        </Panel>
      );
    default:
      return null;
  }
}
