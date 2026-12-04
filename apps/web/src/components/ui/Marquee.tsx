import { useState } from 'react';
import { MARQUEE } from '../../content/copy';
import './marquee.css';

/**
 * Marquee band (design-v3 §5.6): outlined Newsreader italic at display-band, one filled word
 * passing the centre column. Two copies of the track translate by 50% in a CSS loop (one
 * composited layer). Pauses on hover and focus (WCAG 2.2.2); static and centred at reduced motion.
 * Constant speed here; the velocity coupling lives in the fx chunk when present.
 */
export function Marquee({ className }: { className?: string }) {
  const [paused, setPaused] = useState(false);
  const words = MARQUEE.text.split(' ').filter(Boolean);
  const track = (hidden: boolean) => (
    <div className="marquee__track" aria-hidden={hidden || undefined}>
      {words.map((w, i) => (
        <span key={i} className={i % 5 === 2 ? 'marquee__w marquee__w--fill' : 'marquee__w'}>
          {w}
        </span>
      ))}
    </div>
  );
  return (
    <div
      className={['marquee', className].filter(Boolean).join(' ')}
      role="group"
      aria-label={MARQUEE.text.replace(/·/g, ',').replace(/\s+/g, ' ').trim()}
      data-marquee
      data-paused={paused ? '' : undefined}
    >
      <button
        type="button"
        className="marquee__pause"
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
      >
        {paused ? 'Play' : 'Pause'}
        <span className="sr-only"> the scrolling band</span>
      </button>
      <div className="marquee__row">
        {track(false)}
        {track(true)}
      </div>
    </div>
  );
}
