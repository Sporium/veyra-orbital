import { useEffect, useState } from 'react';
import { CABINS, formatCredits } from '@veyra/shared';
import { SITE, countdownParts } from '../../../content/site';
import { Button } from '../../../components/ui/Button';
import { ButtonLink } from '../../../components/ui/Button';
import type { SuccessData } from '../state/reserveReducer';
import { formatDate } from '../state/format';

function useLaunchClock(launchDate: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const { years, days } = countdownParts(now, launchDate);
  const launch = Date.parse(`${launchDate}T${SITE.launchTimeUtc}:00Z`);
  const rest = Math.max(0, Math.floor((launch - now.getTime()) / 1000)) % 86_400;
  const p = (n: number) => String(n).padStart(2, '0');
  return `T− ${years}Y ${days}D ${p(Math.floor(rest / 3600))}:${p(Math.floor((rest % 3600) / 60))}:${p(rest % 60)}`;
}

export function Success({ data }: { data: SuccessData }) {
  const clock = useLaunchClock(data.launchDate);
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(data.reference).then(() => setCopied(true));
  };
  return (
    <section
      aria-labelledby="success-title"
      className="rf-success relative overflow-hidden rounded-input border border-line bg-deep p-8 md:p-14"
    >
      <span className="rf-flood" aria-hidden="true" />
      <svg
        width="56"
        height="56"
        viewBox="0 0 56 56"
        aria-hidden="true"
        className="relative text-terminator"
      >
        <circle
          className="rf-ring"
          cx="28"
          cy="28"
          r="26"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          pathLength={1}
        />
        <path d="M18 29l7 7 13-14" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <h2
        id="success-title"
        tabIndex={-1}
        className="relative mt-8 font-display text-display-m font-light text-bone"
      >
        Your seat is held.
      </h2>
      <p className="relative mt-6 font-mono text-mono-xs tracking-mono text-dust uppercase">
        Reference
      </p>
      <p
        className="relative mt-1 flex flex-wrap items-center gap-4 font-mono text-[1.75rem] tracking-[0.04em] text-bone tnum"
        aria-live="polite"
      >
        <span>{data.reference}</span>
        <Button variant="ghost" onClick={copy} className="!min-h-9 !px-4">
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </p>
      <p className="relative mt-6 text-body text-mist">
        {CABINS[data.cabin].name}, {formatDate(data.launchDate)} · {data.departureCode} ·{' '}
        {data.guests} {data.guests === 1 ? 'guest' : 'guests'}
        {data.totalMinor ? ` · ${formatCredits(data.totalMinor)}` : ''}
      </p>
      <p className="relative mt-2 text-body text-mist">
        A specialist will contact you within two working days.
      </p>
      <p
        className="relative mt-10 font-mono text-mono-s tracking-mono text-terminator tnum"
        aria-hidden="true"
      >
        {clock}
      </p>
      <p className="sr-only">Launch on {formatDate(data.launchDate)}</p>
      <ButtonLink to="/" variant="ghost" className="relative mt-10">
        Back to Veyra Orbital
      </ButtonLink>
    </section>
  );
}
