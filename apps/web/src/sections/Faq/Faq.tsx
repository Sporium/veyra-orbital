import { useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Container } from '../../components/ui/Container';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { FAQ } from '../../content/faq';
import './faq.css';

/** Accessible accordion: one button per question (aria-expanded, aria-controls), arrow-key roving. */
export default function Faq() {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const onKey = (e: KeyboardEvent, i: number) => {
    const last = FAQ.length - 1;
    const next =
      e.key === 'ArrowDown'
        ? (i + 1) % FAQ.length
        : e.key === 'ArrowUp'
          ? (i + last) % FAQ.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    buttons.current[next]?.focus();
  };

  return (
    <section id="faq" aria-labelledby="faq-title" className="relative scroll-mt-24 py-section">
      <Container className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <SectionLabel index={7} sticky>
            FAQ
          </SectionLabel>
          <h2
            id="faq-title"
            className="mt-10 font-serif text-display-m font-light text-balance text-bone"
          >
            Before you ask.
          </h2>
        </div>
        <div className="md:col-span-7 md:col-start-6">
          {FAQ.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="faq-item" data-open={isOpen ? '' : undefined}>
                <h3>
                  <button
                    type="button"
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    id={`${base}-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`${base}-a${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className="flex min-h-14 w-full items-center justify-between gap-6 py-5 pl-6 text-left text-bone"
                  >
                    <span className="flex gap-5">
                      <span
                        aria-hidden="true"
                        className="pt-[0.45em] font-mono text-mono-xs tracking-mono text-dust tnum"
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="font-serif text-title font-[340]">{item.q}</span>
                    </span>
                    <span aria-hidden="true" className="faq-plus text-mist" />
                  </button>
                </h3>
                <div
                  id={`${base}-a${i}`}
                  role="region"
                  aria-labelledby={`${base}-q${i}`}
                  className="faq-panel"
                >
                  <div>
                    <p className="max-w-[56ch] pb-8 pl-[3.75rem] text-body text-mist">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
