import { useEffect, useRef, useState } from 'react';
import { Container } from '../../components/ui/Container';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { ArtImage } from '../../components/media/ArtImage';
import { artProps } from '../../content/art';
import { EXPERIENCE_ROWS } from '../../content/experiences';
import { ticker } from '../../lib/fx/ticker';
import { useMotionLevel } from '../../lib/motion-context';

/**
 * Six rows. On a fine pointer the hovered or focused row shows one 4:3 graded crop that follows the
 * cursor (lerp 0.15, full motion; snapped in calm). Small screens get a static thumbnail per row.
 */
export default function Experiences() {
  const { isFull, isReduced } = useMotionLevel();
  const [active, setActive] = useState<number | null>(null);
  const follower = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (active === null) return;
    const el = follower.current;
    if (!el) return;
    const off = ticker.add((_t, dt) => {
      const k = isFull ? 1 - Math.exp(-dt / 100) : 1;
      pos.current.x += (target.current.x - pos.current.x) * k;
      pos.current.y += (target.current.y - pos.current.y) * k;
      el.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
    });
    return off;
  }, [active, isFull]);

  const move = (e: React.PointerEvent | React.FocusEvent, rect?: DOMRect) => {
    if ('clientX' in e) target.current = { x: e.clientX + 24, y: e.clientY - 100 };
    else if (rect) target.current = { x: rect.right - 320, y: rect.top - 40 };
  };

  return (
    <section
      id="experiences"
      aria-labelledby="experiences-title"
      className="relative scroll-mt-24 py-section"
    >
      <Container>
        <SectionLabel index={4}>Experiences</SectionLabel>
        <h2
          id="experiences-title"
          className="mt-10 max-w-[16ch] font-serif text-display-m font-light text-balance text-bone"
        >
          Nothing to do but look. Plenty to do while you do.
        </h2>
        <ol className="mt-16 border-t border-line" onPointerLeave={() => setActive(null)}>
          {EXPERIENCE_ROWS.map((r, i) => (
            <li
              key={r.id}
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focus reveals the crop, same as hover
              tabIndex={0}
              onPointerEnter={(e) => {
                move(e);
                pos.current = { ...target.current };
                setActive(i);
              }}
              onPointerMove={(e) => move(e)}
              onFocus={(e) => {
                move(e, e.currentTarget.getBoundingClientRect());
                pos.current = { ...target.current };
                setActive(i);
              }}
              onBlur={() => setActive(null)}
              className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-6 border-b border-line py-6 outline-offset-4 transition-colors duration-(--dur-ui) ease-(--ease-ui) focus-visible:outline-2 focus-visible:outline-terminator md:grid-cols-[4rem_1fr_1.2fr] md:py-8"
            >
              <span className="font-mono text-mono-s tracking-mono text-dust tnum">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="font-serif text-title font-[340] text-bone transition-transform duration-(--dur-reveal) ease-(--ease-drift) group-hover:translate-x-2 group-focus-visible:translate-x-2">
                {r.title}
              </h3>
              <p className="col-start-2 mt-2 text-small text-mist md:col-start-3 md:mt-0">
                {r.line}
              </p>
              <div className="col-start-3 row-start-1 w-20 md:hidden">
                <ArtImage
                  {...artProps(r.art)}
                  alt=""
                  widths={[640]}
                  width={640}
                  height={Math.round(640 * 0.66)}
                  sizes="80px"
                />
              </div>
            </li>
          ))}
        </ol>
      </Container>
      {active !== null && !isReduced && (
        <div
          ref={follower}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-30 hidden aspect-[4/3] w-[300px] overflow-hidden border border-line-strong md:block"
        >
          <ArtImage
            {...artProps(EXPERIENCE_ROWS[active]!.art)}
            alt=""
            widths={[640]}
            width={640}
            height={Math.round(640 * 0.66)}
            sizes="300px"
            className="h-full w-full"
          />
        </div>
      )}
    </section>
  );
}
