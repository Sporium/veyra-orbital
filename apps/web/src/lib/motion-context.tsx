import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import {
  downgradeMotion,
  getMotionLevel,
  refreshMotionLevel,
  setMotionPreference,
  subscribeMotionLevel,
  type MotionLevel,
} from './motion-level';

export interface MotionApi {
  level: MotionLevel;
  isFull: boolean;
  isCalm: boolean;
  isReduced: boolean;
  /** Footer Motion toggle: persist 'full' | 'calm', or null to go back to automatic. */
  setPreference: (pref: 'full' | 'calm' | null) => void;
  /** Automatic downgrade (watchdog). Never upgrades. */
  downgrade: (to: MotionLevel, reason: string) => void;
}

const Ctx = createContext<MotionApi | null>(null);

const subscribe = subscribeMotionLevel;
const getServerSnapshot = (): MotionLevel => 'full';

export function MotionProvider({ children }: { children: ReactNode }) {
  const level = useSyncExternalStore(subscribe, getMotionLevel, getServerSnapshot);

  // Follow live changes of the OS setting.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', refreshMotionLevel);
    return () => mq.removeEventListener('change', refreshMotionLevel);
  }, []);

  const api = useMemo<MotionApi>(
    () => ({
      level,
      isFull: level === 'full',
      isCalm: level === 'calm',
      isReduced: level === 'reduced',
      setPreference: (pref) => void setMotionPreference(pref),
      downgrade: (to, reason) => void downgradeMotion(to, reason),
    }),
    [level],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

/** The current motion level plus the toggle API. Must be used under <MotionProvider>. */
// eslint-disable-next-line react-refresh/only-export-components
export function useMotionLevel(): MotionApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMotionLevel must be used inside <MotionProvider>');
  return v;
}
