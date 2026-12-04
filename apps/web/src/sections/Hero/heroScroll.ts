/**
 * Hero scroll-out (design-v3 §8, Hero). The three h1 lines leave at 0.6x, 0.8x and 1.0x of the
 * scroll speed, the limb sinks 20 vh, and the copy fades. At full motion on desktop the lines also
 * skew with scroll velocity (-3 to 3 deg). Calm keeps the parallax without the skew; reduced
 * motion mounts nothing. The hero is prerendered HTML: only transforms and opacity are written,
 * never the text. Lazy chunk, loaded from Landing after load.
 */
import { gsap, motionScope } from '../../lib/gsap';
import { damp } from '../../lib/motion';
import { ticker } from '../../lib/fx/ticker';
import { scrollVelocity } from '../../lib/scroll';

const SPEEDS = [0.6, 0.8, 1] as const;

export function mountHeroScroll(): () => void {
  return motionScope(({ level, desktop }) => {
    const hero = document.getElementById('hero');
    if (!hero || level === 'reduced') return;
    const lines = [...hero.querySelectorAll<HTMLElement>('[data-hero-line]')];
    const limb = hero.querySelector<HTMLElement>('[data-hero-limb]');
    const bottom = hero.querySelector<HTMLElement>('[data-hero-bottom]');
    const tag = hero.querySelector<HTMLElement>('[data-hero-tag]');
    const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } as const;

    // Lines lag the page by (1 - speed): line 1 lingers longest.
    lines.forEach((line, i) => {
      const lag = 1 - (SPEEDS[i] ?? 1);
      gsap.to(line, {
        y: () => hero.offsetHeight * lag,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { ...st, end: 'bottom 15%' },
      });
    });
    if (limb) gsap.to(limb, { y: () => window.innerHeight * 0.2, ease: 'none', scrollTrigger: st });
    if (bottom)
      gsap.to(bottom, {
        opacity: 0,
        y: -40,
        ease: 'none',
        scrollTrigger: { ...st, end: 'bottom 55%' },
      });
    if (tag)
      gsap.to(tag, { opacity: 0, ease: 'none', scrollTrigger: { ...st, end: 'bottom 75%' } });

    if (level !== 'full' || !desktop) return;
    const setters = lines.map((l) => gsap.quickSetter(l, 'skewY', 'deg') as (v: number) => void);
    let skew = 0;
    const off = ticker.add((_t, dt) => {
      const v = Math.max(-3, Math.min(3, scrollVelocity() * 0.12));
      skew += (v - skew) * damp(dt, 120);
      const s = Math.abs(skew) < 0.01 ? 0 : skew;
      setters.forEach((set) => set(s));
    }, 4);
    return () => {
      off();
      setters.forEach((set) => set(0));
    };
  });
}
