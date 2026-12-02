/**
 * HeroStage: the above-the-fold hero, rendered to static HTML at build time by
 * build/prerender-hero.tsx and injected into index.html as #hero-static. It is NOT rendered by
 * React at runtime (lib/hero-static.ts adopts the DOM nodes).
 *
 * Rules for this file: pure and SSR-safe (no hooks, no window), no imports that touch the DOM,
 * and every animation lives in src/styles/boot.css (inlined in index.html), so the LCP text paints
 * without waiting for JS. Hooks for GSAP are the data-hero-* attributes.
 */
import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { HERO } from '../../content/copy';
import { SECTIONS, ROUTES, countdownLabel } from '../../content/site';
import { buttonClasses } from '../../components/ui/button-classes';

/** One arc, reused for the body, the atmosphere rim and the sunrise sweep. Stretched with the box. */
const LIMB = 'M-60 120 Q800 -120 1660 120';

export function HeroStage({ now = new Date() }: { now?: Date }) {
  const t = countdownLabel(now);
  const { alt, vel, orbit } = HERO.readouts;
  return (
    <section id={SECTIONS[0].id} className="hero" aria-labelledby="hero-title" data-hero>
      <div className="hero__sky" aria-hidden="true" />
      <div className="hero__stars" aria-hidden="true" />
      <div className="flood hero__flood" aria-hidden="true" data-hero-flood />

      <div className="hero__limb" aria-hidden="true" data-hero-limb>
        <svg viewBox="0 0 1600 420" preserveAspectRatio="none" focusable="false">
          <defs>
            <linearGradient id="limb-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0d1117" />
              <stop offset="0.35" stopColor="#080a0e" />
              <stop offset="1" stopColor="#050608" />
            </linearGradient>
            <linearGradient id="limb-sun" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#e8a65e" stopOpacity="0" />
              <stop offset="0.2" stopColor="#e8a65e" />
              <stop offset="0.4" stopColor="#f6d9b0" />
              <stop offset="0.75" stopColor="#e8a65e" stopOpacity="0.25" />
              <stop offset="1" stopColor="#e8a65e" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${LIMB} L1660 420 L-60 420 Z`} fill="url(#limb-fill)" />
          <g className="limb-rim">
            <path className="limb-rim__halo" d={LIMB} />
            <path className="limb-rim__line" d={LIMB} />
          </g>
          <path className="limb-sun" d={LIMB} pathLength="1" />
        </svg>
        <div className="hero__bloom loop" />
      </div>

      <div className="hero__horizon" aria-hidden="true" />

      <p className="ro ro--tl" aria-hidden="true" data-hero-readout="alt">
        <span className="ro__label">{alt.label}</span>
        <span className="ro__val ro__val--alt" />
        <span className="ro__unit">{alt.unit}</span>
      </p>
      <p className="ro ro--tr ro--desktop" aria-hidden="true" data-hero-readout="vel">
        <span className="ro__label">{vel.label}</span>
        <span className="ro__val ro__val--vel" />
        <span className="ro__unit">{vel.unit}</span>
      </p>
      <p className="ro ro--bl ro--desktop" aria-hidden="true" data-hero-readout="orbit">
        <span className="ro__label">{orbit.label}</span>
        <span className="ro__val">{orbit.value}</span>
        <span className="ro__unit">{orbit.unit}</span>
      </p>
      <p className="ro ro--br" aria-hidden="true" data-hero-readout="t">
        <span className="ro__val">{t}</span>
      </p>

      <div className="hero__copy" data-hero-copy>
        <div className="hero__top">
          <p className="hero__tag" data-hero-tag>
            {HERO.tag}
          </p>
          <h1 id="hero-title" className="hero__h1" data-hero-h1>
            {HERO.headline.map((line, i) => (
              <Fragment key={line.text}>
                {i > 0 ? ' ' : null}
                <span className={`hl hl--${i + 1}`} style={{ '--i': i } as CSSProperties}>
                  <span className="hl__in" data-hero-line>
                    {'em' in line && line.em ? <em>{line.text}</em> : line.text}
                  </span>
                </span>
              </Fragment>
            ))}
          </h1>
        </div>
        <div className="hero__bottom" data-hero-bottom>
          <p className="hero__sub">{HERO.subline}</p>
          <p className="hero__ctas">
            <a
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
              href={ROUTES.reserve}
              data-magnetic
            >
              <span data-magnetic-label className="relative inline-flex items-center gap-3">
                {HERO.ctaPrimary}
              </span>
            </a>
            <a
              className={buttonClasses({ variant: 'ghost', size: 'lg' })}
              href={`#${SECTIONS[1].id}`}
            >
              <span data-magnetic-label className="relative inline-flex items-center gap-3">
                {HERO.ctaSecondary}
                <span aria-hidden="true">{'↓'}</span>
              </span>
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
