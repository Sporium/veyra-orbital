import { Container } from '../../components/ui/Container';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { ButtonLink } from '../../components/ui/Button';
import { ArtImage } from '../../components/media/ArtImage';
import { artProps } from '../../content/art';
import { CABIN_VIEWS, type CabinView } from '../../content/cabins';
import { cn } from '../../lib/cn';
import './station.css';

function Cabin({ c }: { c: CabinView }) {
  const win = artProps(c.art);
  return (
    <li
      data-cursor="view"
      className="cabin w-[86vw] max-w-[28rem] shrink-0 snap-start lg:w-auto lg:max-w-none"
    >
      <div
        className="relative aspect-[4/5] overflow-hidden border border-line"
        style={{
          background:
            'radial-gradient(120% 70% at 20% 0%, rgb(232 166 94 / 0.16), transparent 60%), linear-gradient(180deg, var(--color-hull) 0%, var(--color-deep) 100%)',
        }}
      >
        {/* Hairline room outline: floor line and wall edge, code only. */}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-[22%] h-px bg-line" />
        <span aria-hidden="true" className="absolute inset-y-0 left-[8%] w-px bg-line" />
        <span aria-hidden="true" className="absolute inset-y-0 right-[8%] w-px bg-line" />
        <div className={cn('cabin-win', `cabin-win--${c.shape}`)}>
          <ArtImage
            {...win}
            alt={`Earth through the ${c.window.toLowerCase()} of the ${c.name} cabin`}
            sizes="(min-width: 1024px) 30vw, 80vw"
            className="h-full w-full"
            imgClassName="h-full object-cover"
          />
        </div>
        <p className="absolute bottom-6 left-6 font-mono text-mono-xs tracking-mono text-mist uppercase tnum">
          {c.area} · {c.window}
        </p>
      </div>
      <div className="mt-6 flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-display-m font-light text-bone">{c.name}</h3>
        <p className="font-mono text-mono-s tracking-mono text-mist uppercase tnum">
          From {c.from}
        </p>
      </div>
      <p className="mt-2 text-body text-mist">{c.line}</p>
      <p className="mt-1 font-mono text-mono-xs tracking-mono text-dust uppercase">{c.guests}</p>
      <ButtonLink to={c.href} variant="ghost" className="mt-6">
        {`Reserve ${c.name}`}
      </ButtonLink>
    </li>
  );
}

/** The Station: three cabins. Native scroll-snap track on small screens, a three-column grid from lg. */
export default function Cabins() {
  return (
    <section
      id="station"
      aria-labelledby="station-title"
      className="relative scroll-mt-24 py-section"
    >
      <Container>
        <SectionLabel index={3}>The Station</SectionLabel>
        <h2
          id="station-title"
          className="mt-10 max-w-[16ch] font-serif text-display-l font-light text-balance text-bone"
        >
          Twelve guests. One very large window.
        </h2>
      </Container>
      <ul
        data-cursor="drag"
        aria-label="Cabins"
        className="cabin-track mt-16 flex snap-x snap-proximity gap-6 overflow-x-auto scroll-px-margin px-margin pb-2 lg:mx-auto lg:grid lg:max-w-content lg:grid-cols-3 lg:gap-gutter lg:overflow-visible"
      >
        {CABIN_VIEWS.map((c) => (
          <Cabin key={c.code} c={c} />
        ))}
      </ul>
    </section>
  );
}
