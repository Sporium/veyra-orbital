import { useEffect } from 'react';
import { useMotionLevel } from '../motion-context';
import type { FxContext } from './index';

/**
 * Emergency switch: build with VITE_FX=off and the fx chunk is dropped from the bundle entirely
 * (the import below becomes dead code). One env var ships the calm site.
 */
export const FX_ENABLED = import.meta.env.VITE_FX !== 'off';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

/** Run `fn` after the page has loaded and the main thread is idle, never during the hero boot. */
export function afterLoadIdle(fn: () => void): () => void {
  let cancelled = false;
  let idleId = 0;
  let timeoutId = 0;
  const run = () => {
    const ric = window.requestIdleCallback as typeof window.requestIdleCallback | undefined;
    if (ric) {
      idleId = ric(() => !cancelled && fn(), { timeout: 3000 });
    } else {
      timeoutId = window.setTimeout(() => !cancelled && fn(), 200);
    }
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener('load', run);
    if (idleId) window.cancelIdleCallback?.(idleId);
    window.clearTimeout(timeoutId);
  };
}

/** Loads the fx chunk once and returns a promise of its mount function (null when disabled). */
export async function loadFx(): Promise<((ctx: FxContext) => () => void) | null> {
  if (!FX_ENABLED) return null;
  const mod = await import('./index');
  return mod.mountFx;
}

/**
 * Mount once in the app shell. Mounts the effects for the current motion level, tears them down
 * and re-mounts when the level changes. Does nothing at `reduced`.
 */
export function useFx() {
  const { level } = useMotionLevel();
  useEffect(() => {
    if (!FX_ENABLED || level === 'reduced') return;
    let dispose: (() => void) | null = null;
    let cancelled = false;
    const cancelWait = afterLoadIdle(() => {
      void loadFx()
        .then((mount) => {
          if (cancelled || !mount) return;
          dispose = mount({ level, finePointer: window.matchMedia(FINE_POINTER).matches });
        })
        .catch(() => {
          // Chunk failed to load: the native cursor and plain buttons stay. Nothing to recover.
        });
    });
    return () => {
      cancelled = true;
      cancelWait();
      dispose?.();
    };
  }, [level]);
}
