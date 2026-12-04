/**
 * Manifesto scroll code (lazy chunk): word-opacity scrub, `Look.` outline-to-fill scrub and the
 * telemetry count-up. At motion level `reduced` nothing is mounted (markup is final). Under
 * 768 px the paragraph fades as one block instead of word by word.
 */
import { gsap, motionScope, ScrollTrigger } from '../../lib/gsap';
import { ease } from '../../lib/motion';

export function mountManifesto(root: HTMLElement): () => void {
  return motionScope(({ level, mobile }) => {
    if (level === 'reduced') return;
    const text = root.querySelector<HTMLElement>('[data-m-text]');
    const words = [...root.querySelectorAll<HTMLElement>('[data-m-word]')];
    const poster = root.querySelector<HTMLElement>('[data-m-poster] .poster');
    if (!text) return;

    if (mobile) {
      gsap.fromTo(
        text,
        { opacity: 0.3 },
        {
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: text, start: 'top 85%', end: 'top 45%', scrub: true },
        },
      );
    } else {
      gsap.fromTo(
        words,
        { opacity: 0.15 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: { trigger: text, start: 'top 78%', end: 'bottom 52%', scrub: true },
        },
      );
    }

    if (poster) {
      gsap.fromTo(
        poster,
        { '--fill': 0 },
        {
          '--fill': 1,
          ease: 'none',
          scrollTrigger: { trigger: poster, start: 'top 88%', end: 'top 42%', scrub: true },
        },
      );
    }

    // Telemetry counts up once, 1200 ms on the settle curve. Finals are restored on teardown.
    const nums = [...root.querySelectorAll<HTMLElement>('.manifesto__tele .text-bone')];
    const finals = nums.map((el) => el.textContent ?? '');
    nums.forEach((el, i) => {
      const final = finals[i]!;
      const target = parseFloat(final);
      if (Number.isNaN(target)) return;
      const dec = final.includes('.') ? final.split('.')[1]!.length : 0;
      const o = { v: 0 };
      el.textContent = (0).toFixed(dec);
      const tween = gsap.to(o, {
        v: target,
        duration: 1.2,
        ease: ease.settle,
        paused: true,
        onUpdate: () => void (el.textContent = o.v.toFixed(dec)),
        onComplete: () => void (el.textContent = final),
      });
      ScrollTrigger.create({
        trigger: el,
        start: 'top 92%',
        once: true,
        onEnter: () => void tween.play(),
      });
    });
    return () => nums.forEach((el, i) => void (el.textContent = finals[i]!));
  }, root);
}
