import { Container } from '../../components/ui/Container';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { ButtonLink } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { useInView } from '../../lib/use-in-view';
import { TIERS, type TierView } from '../../content/tiers';
import { PriceCount } from './PriceCount';
import './missions.css';

function Tier({ t }: { t: TierView }) {
  const [ref, inView] = useInView<HTMLLIElement>();
  return (
    <li
      ref={ref}
      data-in={inView ? '' : undefined}
      className={cn(
        'tier relative flex flex-col border border-line bg-deep p-8 md:p-10',
        t.featured && 'order-first lg:order-none',
      )}
    >
      {t.featured && (
        <span
          aria-hidden="true"
          className="tier__rule absolute inset-x-0 top-0 h-px origin-left bg-terminator"
        />
      )}
      <p
        aria-hidden={t.featured ? undefined : true}
        className="mb-6 h-4 font-mono text-mono-xs tracking-mono text-terminator uppercase"
      >
        {t.featured ? 'Most chosen' : ''}
      </p>
      <h3 className="font-serif text-title font-[340] text-bone">{t.name}</h3>
      <p className="mt-1 font-mono text-mono-s tracking-mono text-mist uppercase">{t.suite}</p>
      <p className="mt-10 font-mono text-[clamp(1.5rem,1.1rem+1.2vw,2.25rem)] leading-none text-bone">
        <PriceCount minor={t.priceMinor} />
      </p>
      <p className="mt-2 font-mono text-mono-xs tracking-mono text-dust uppercase">Per cabin</p>
      <p className="mt-8 text-small text-mist">{t.duration}</p>
      <ul className="mt-6 flex-1 space-y-3 border-t border-line pt-6 text-small text-bone">
        {t.includes.map((i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden="true" className="mt-[0.7em] h-px w-3 shrink-0 bg-mist" />
            {i}
          </li>
        ))}
      </ul>
      <ButtonLink
        to={t.href}
        variant={t.featured ? 'primary' : 'ghost'}
        magnetic
        className="mt-10 self-start"
      >
        {`Reserve ${t.name}`}
      </ButtonLink>
    </li>
  );
}

/** Mission tiers. Three columns; Meridian is featured and comes first on mobile. */
export default function Missions() {
  return (
    <section
      id="missions"
      aria-labelledby="missions-title"
      className="relative scroll-mt-24 py-section"
    >
      <Container>
        <SectionLabel index={6}>Missions</SectionLabel>
        <h2
          id="missions-title"
          className="mt-10 max-w-[18ch] font-serif text-display-m font-light text-balance text-bone"
        >
          Three ways to spend a week above everything.
        </h2>
        <p className="mt-6 max-w-[48ch] text-body-l text-mist">
          Every mission is seven nights in orbit. One or two guests share a cabin at the same price.
        </p>
        <ul className="mt-16 grid gap-6 lg:grid-cols-3 lg:gap-gutter">
          {TIERS.map((t) => (
            <Tier key={t.code} t={t} />
          ))}
        </ul>
      </Container>
    </section>
  );
}
