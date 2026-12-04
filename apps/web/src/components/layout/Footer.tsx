import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Container } from '../ui/Container';
import { ART_CREDIT } from '../../content/art';
import { SECTIONS } from '../../content/site';
import { useMotionLevel } from '../../lib/motion-context';
import { stationGroundPoint } from '../../sections/Earth/orbit';
import { Wordmark } from './Wordmark';

const COLUMNS: ReadonlyArray<{
  title: string;
  items: ReadonlyArray<{ label: string; href?: string }>;
}> = [
  {
    title: 'Explore',
    items: SECTIONS.filter((s) => s.id !== 'hero' && s.id !== 'earth').map((s) => ({
      label: s.label,
      href: `#${s.id}`,
    })),
  },
  {
    title: 'Company',
    items: [
      { label: 'Press', href: 'mailto:press@veyra-orbital.example' },
      { label: 'Careers', href: 'mailto:careers@veyra-orbital.example' },
      { label: 'Contact', href: 'mailto:hello@veyra-orbital.example' },
    ],
  },
  { title: 'Legal', items: [{ label: 'Legal' }, { label: 'Privacy' }] },
];

const pad = (n: number) => String(n).padStart(2, '0');
const coord = (v: number, pos: string, neg: string) =>
  `${Math.abs(v).toFixed(1)}° ${v >= 0 ? pos : neg}`;

/** UTC clock and the station's computed position. Decorative: aria-hidden, one tick per second. */
function StationReadout() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const p = stationGroundPoint(now.getTime() / 1000);
  return (
    <p aria-hidden="true" className="font-mono text-mono-xs tracking-mono text-dust uppercase tnum">
      {`UTC ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} · ${coord(p.lat, 'N', 'S')} ${coord(p.lon, 'E', 'W')}`}
    </p>
  );
}

/** Footer Motion toggle: visible to everyone (WCAG 2.2.2 pause control for the marquee and motion). */
function MotionToggle() {
  const { level, isCalm, isReduced, setPreference } = useMotionLevel();
  return (
    <button
      type="button"
      aria-pressed={isCalm || isReduced}
      disabled={isReduced}
      onClick={() => setPreference(isCalm ? 'full' : 'calm')}
      className="min-h-11 rounded-pill border border-line-strong px-5 font-mono text-mono-s tracking-mono text-mist uppercase transition-colors duration-(--dur-ui) ease-(--ease-ui) hover:border-bone/60 hover:text-bone disabled:opacity-50"
    >
      {`Motion: ${isReduced ? 'Reduced' : level === 'full' ? 'Full' : 'Calm'}`}
    </button>
  );
}

/** In-page anchors become "/#id" so they work from /reserve too; mailto stays a plain link. */
function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = 'text-mist transition-colors duration-(--dur-ui) ease-(--ease-ui) hover:text-bone';
  return href.startsWith('#') ? (
    <Link to={`/${href}`} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {children}
    </a>
  );
}

export default function Footer() {
  return (
    <footer aria-label="Site" className="relative overflow-hidden bg-void pt-section">
      <Container>
        <div className="grid gap-12 md:grid-cols-12">
          <p className="max-w-[30ch] font-serif text-title font-light text-bone md:col-span-5">
            A private station, 408 km up. Week-long stays from 2031.
          </p>
          <nav aria-label="Footer" className="grid grid-cols-3 gap-8 md:col-span-7">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="font-mono text-mono-xs tracking-mono text-dust uppercase">
                  {col.title}
                </p>
                <ul className="mt-4 space-y-3 text-small">
                  {col.items.map((i) => (
                    <li key={i.label}>
                      {i.href ? (
                        <FooterLink href={i.href}>{i.label}</FooterLink>
                      ) : (
                        <span className="text-mist">{i.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="font-mono text-mono-xs tracking-mono text-dust uppercase">
            Veyra Orbital is a fictional company · A design study · {ART_CREDIT}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <StationReadout />
            <MotionToggle />
          </div>
        </div>
      </Container>
      <Wordmark />
    </footer>
  );
}
