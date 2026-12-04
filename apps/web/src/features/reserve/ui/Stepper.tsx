import { cn } from '../../../lib/cn';
import type { StepNumber } from '../state/draftStorage';

const STEPS = [
  { n: 1, label: 'Departure', alt: '0 KM' },
  { n: 2, label: 'Cabin', alt: '100 KM' },
  { n: 3, label: 'Guests', alt: '250 KM' },
  { n: 4, label: 'Review', alt: '408 KM' },
] as const;

interface Props {
  step: StepNumber;
  /** Highest step the guest may jump back to. */
  reached: StepNumber;
  onGo: (step: StepNumber) => void;
}

/** A mini altitude ruler: four ticks on a rail, a needle that glides to the current step. */
export function Stepper({ step, reached, onGo }: Props) {
  return (
    <nav aria-label="Reservation steps" className="relative">
      <div className="relative h-px bg-line-strong" aria-hidden="true">
        <span
          className="absolute top-0 left-0 block h-px w-1/4 transition-transform duration-600 ease-(--ease-orbit)"
          style={{ transform: `translateX(${(step - 1) * 100}%)` }}
          data-needle
        >
          <span className="absolute -top-[5px] left-0 h-[11px] w-px bg-terminator" />
        </span>
      </div>
      <ol className="mt-4 grid grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const done = s.n < step;
          const current = s.n === step;
          const canGo = s.n <= reached && !current;
          return (
            <li key={s.n}>
              <button
                type="button"
                onClick={() => canGo && onGo(s.n)}
                aria-current={current ? 'step' : undefined}
                aria-disabled={!canGo && !current ? true : undefined}
                className={cn(
                  'flex min-h-11 w-full flex-col items-start gap-1 text-left font-mono text-mono-xs tracking-mono uppercase transition-colors duration-(--dur-ui)',
                  current
                    ? 'text-terminator'
                    : done || canGo
                      ? 'text-bone hover:text-terminator'
                      : 'text-dust',
                )}
              >
                <span className="tnum">
                  {String(s.n).padStart(2, '0')}
                  <span className="hidden sm:inline"> {s.label}</span>
                </span>
                <span className="hidden text-dust sm:block tnum">{s.alt}</span>
                <span className="sr-only sm:hidden">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
