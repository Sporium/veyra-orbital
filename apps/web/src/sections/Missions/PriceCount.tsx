import { useEffect, useRef, useState } from 'react';
import { MINOR_PER_CREDIT } from '@veyra/shared';
import { countUpValue, group } from '../../lib/count-up';
import { ticker } from '../../lib/fx/ticker';
import { useInView } from '../../lib/use-in-view';
import { useMotionLevel } from '../../lib/motion-context';

/** `VC 3,800,000` counting up on enter (900 ms, settle ease). Static at motion level `reduced`. */
export function PriceCount({ minor, className }: { minor: number; className?: string }) {
  const credits = Math.round(minor / MINOR_PER_CREDIT);
  const { isReduced } = useMotionLevel();
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [value, setValue] = useState(isReduced ? credits : 0);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (isReduced) {
      setValue(credits);
      return;
    }
    if (!inView) return;
    start.current = null;
    const off = ticker.add((now) => {
      start.current ??= now;
      const v = countUpValue(credits, now - start.current, 900);
      setValue(v);
      if (v === credits) off();
    });
    return off;
  }, [inView, isReduced, credits]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{`VC ${group(credits)}`}</span>
      <span aria-hidden="true" className="tnum">{`VC ${group(value)}`}</span>
    </span>
  );
}
