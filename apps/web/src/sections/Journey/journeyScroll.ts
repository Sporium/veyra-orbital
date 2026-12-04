/**
 * Journey scroll controller (lazy chunk). One ScrollTrigger reports progress of the sticky
 * section; a damped value follows it on the shared ticker and each change is written with
 * applyFrame plus the HUD, poster words and copy. Flood fires once, forward only, at p = 0.32.
 * Mobile: native scroll, no skew, no weight scrub. Calm: no weight scrub, no skew.
 */
import { gsap, motionScope, ScrollTrigger } from '../../lib/gsap';
import { damp } from '../../lib/motion';
import { ticker } from '../../lib/fx/ticker';
import { watchFrames } from '../../lib/fx/watchdog';
import { scrollVelocity } from '../../lib/scroll';
import { triggerFlood } from '../../lib/fx/flood';
import { applyFrame, applyPlateStates } from './journeyApply';
import { FLOOD_P, formatClock, journeyState, type JourneyFrame } from './journeyState';

const q = <T extends HTMLElement>(root: ParentNode, s: string) => root.querySelector<T>(s);

export function mountJourney(section: HTMLElement): () => void {
  return motionScope(({ level, desktop, mobile }) => {
    const stage = q(section, '[data-j-stage]');
    const art = q(section, '[data-j="root"]');
    if (!stage || !art) return;
    const copy = [...section.querySelectorAll<HTMLElement>('[data-j-chapter]')];
    const words = copy.map((c) => q<HTMLElement>(c, '.poster'));
    const ticks = [...section.querySelectorAll<HTMLElement>('[data-j-tick]')];
    const hud = {
      t: q(section, '[data-j-hud="t"]'),
      alt: q(section, '[data-j-hud="alt"]'),
      vel: q(section, '[data-j-hud="vel"]'),
      chapter: q(section, '[data-j-hud="chapter"]'),
    };
    const wipe = level === 'full';
    const weight = level === 'full' && desktop;
    const skewOn = level === 'full' && desktop;

    let size = { w: stage.clientWidth, h: stage.clientHeight, mobile };
    let target = 0;
    let shown = -1;
    let lastChapter = -1;
    let flooded = false;
    let skew = 0;
    let off: (() => void) | null = null;
    let stopWatch: (() => void) | null = null;

    const text = (el: HTMLElement | null | undefined, v: string) => {
      if (el && el.textContent !== v) el.textContent = v;
    };

    const paint = (f: JourneyFrame) => {
      applyFrame(art, f, size);
      copy.forEach((c, i) => {
        const d = f.copy[i]!;
        c.style.opacity = String(Math.round(d.opacity * 1000) / 1000);
        c.style.transform = `translate3d(0,${d.y.toFixed(2)}px,0)`;
        c.style.visibility = d.opacity < 0.01 ? 'hidden' : 'visible';
        const w = words[i];
        if (w) {
          w.style.setProperty('--fill', f.word[i]!.fill.toFixed(3));
          if (weight)
            w.style.fontVariationSettings = `'opsz' 72, 'wght' ${Math.round(f.word[i]!.wght)}`;
          if (skewOn) w.style.transform = `skewY(${skew.toFixed(2)}deg)`;
        }
      });
      ticks.forEach((t, i) => t.toggleAttribute('data-on', i <= f.chapter));
      text(hud.t, formatClock(f.t).slice(3));
      text(hud.alt, String(Math.round(f.alt)));
      text(hud.vel, f.vel.toFixed(2));
      text(hud.chapter, `0${f.chapter + 1}/04`);
      if (f.chapter !== lastChapter) {
        if (lastChapter < 0 || !wipe) applyPlateStates(art, f.chapter);
        else wipePlates(art, lastChapter, f.chapter);
        lastChapter = f.chapter;
      }
      if (!flooded && f.p >= FLOOD_P && f.p < FLOOD_P + 0.08) {
        flooded = true;
        triggerFlood('orbit');
      }
      if (f.p < FLOOD_P - 0.04) flooded = false; // re-arm only when scrolling back past it
    };

    const tick = (_t: number, dt: number) => {
      const k = mobile ? 1 : damp(dt, 90);
      shown = shown < 0 ? target : shown + (target - shown) * k;
      if (Math.abs(target - shown) < 1e-4) shown = target;
      if (skewOn) {
        const v = Math.max(-3, Math.min(3, scrollVelocity() * 0.12));
        skew += (v - skew) * damp(dt, 120);
      }
      paint(journeyState(shown));
      if (shown === target && Math.abs(skew) < 0.01) {
        off?.();
        off = null;
      }
    };
    const wake = () => {
      off ??= ticker.add(tick, 3);
    };

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        target = self.progress;
        wake();
      },
      onToggle: (self) => {
        if (self.isActive) {
          section.setAttribute('data-pinned', '');
          stopWatch ??= watchFrames('journey');
        } else section.removeAttribute('data-pinned');
      },
    });
    target = st.progress;
    shown = target;
    paint(journeyState(target));
    const onResize = () => {
      size = { w: stage.clientWidth, h: stage.clientHeight, mobile };
      shown = -1;
      wake();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      off?.();
      stopWatch?.();
      st.kill();
      section.removeAttribute('data-pinned');
    };
  }, section);
}

/**
 * Chapter change: the new plate wipes up from the bottom (forward) or the old one wipes back down
 * (backward), 1200 ms on a gentle in-out curve (the aperture curve swept most of the frame in ~200 ms, which read as a flash). Time-based, so it never parks half-wiped. Plates
 * skipped by a fast scrub are set directly.
 */
function wipePlates(art: HTMLElement, from: number, to: number) {
  const plates = [...art.querySelectorAll<HTMLElement>('[data-j-plate]')];
  plates.forEach((pl, i) => {
    const shown = i <= to;
    const was = i <= from;
    if (shown === was) return;
    const edge = i === to || i === from ? 'wipe' : 'jump';
    const target = shown ? 'inset(0%)' : 'inset(100% 0% 0% 0%)';
    if (edge === 'jump') {
      gsap.set(pl, { clipPath: target, overwrite: true });
      return;
    }
    gsap.to(pl, { clipPath: target, duration: 1.2, ease: 'power2.inOut', overwrite: true });
  });
}
