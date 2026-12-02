/**
 * Every visible string that is shared across sections lives here. HeroStage is rendered from this
 * file at build time (build/prerender-hero.tsx), so keep it free of imports that touch the DOM.
 * Section-specific copy (faq, experiences, journey chapters) gets its own file next to this one.
 */
import { SITE } from './site';

export const NAV = {
  links: [
    { id: 'journey', label: 'Journey' },
    { id: 'station', label: 'Station' },
    { id: 'missions', label: 'Missions' },
    { id: 'faq', label: 'FAQ' },
  ],
  cta: 'Reserve a seat',
  menu: 'Menu',
  close: 'Close',
  skip: 'Skip to content',
} as const;

export const HERO = {
  /** The h1, three lines. `em` marks the one italic word. Reads as "Seven days above everything." */
  headline: [{ text: 'Seven days' }, { text: 'above', em: true }, { text: 'everything.' }],
  subline: 'A private station, 408 km up. Sixteen sunrises a day.',
  ctaPrimary: 'Reserve a seat',
  ctaSecondary: 'See the journey',
  tag: 'FIRST FLIGHTS · MARCH 2031',
  /** Corner readouts. Counters run in CSS (@property); finals are what no-JS and reduced motion show. */
  readouts: {
    alt: { label: 'ALT', value: SITE.altitudeKm, unit: 'KM' },
    vel: { label: 'VEL', value: SITE.velocityKmS, unit: 'KM/S' },
    orbit: { label: 'ORBIT', value: String(SITE.orbitMinutes), unit: 'MIN' },
  },
} as const;

export const MANIFESTO = {
  text: 'Four hundred kilometres up, the noise stops. The planet turns beneath you, slowly, every ninety-two minutes. We built a place to watch it. Twelve guests. Seven days. Nothing to do but look.',
  poster: 'Look.',
  telemetry: [
    { label: 'ALT', value: '408', unit: 'KM' },
    { label: 'VEL', value: '7.66', unit: 'KM/S' },
    { label: 'ORBIT', value: '92', unit: 'MIN' },
    { label: 'GUESTS', value: '12', unit: '' },
  ],
} as const;

export const MARQUEE = {
  text: 'SEVEN DAYS · SIXTEEN SUNRISES A DAY · 408 KM · TWELVE GUESTS ·',
} as const;

export const FINAL_CTA = {
  lead: 'The planet is waiting to be',
  poster: 'Seen.',
  cta: 'Reserve a seat',
  tag: 'NEXT WINDOW',
} as const;

export const FOOTER = {
  motionLabel: 'Motion',
  motionFull: 'Full',
  motionCalm: 'Calm',
  legal: 'Veyra Orbital is a fictional company. Veyra Credits (VC) are virtual coins.',
} as const;

export const ERRORS = {
  routeTitle: 'This part of the sky did not load.',
  routeBody: 'The page failed to load, usually after an update. Reloading fixes it.',
  reload: 'Reload',
  earthFallback: 'The live Earth is resting. The still view shows the same station orbit.',
} as const;

/** Plain-text headline, for aria-label, document title and tests. */
export const HERO_HEADLINE_TEXT = HERO.headline.map((l) => l.text).join(' ');
