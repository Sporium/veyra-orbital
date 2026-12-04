/**
 * The `fx` chunk entry (design-v3 §9.1). Loaded by lib/fx/load-fx.ts on idle after `load`, never
 * at `reduced`, never when VITE_FX=off. Every effect is a module with the levels it runs at and
 * whether it needs a desktop pointer; this list is the single place that gates them, so a level
 * change mounts and unmounts exactly the right set.
 *
 * To add an effect (scramble, marquee, ruler, poster words, wordmark, flood controller): create
 * lib/fx/<name>.ts exporting a `mount*(): () => void` and add one line to MODULES.
 */
import type { MotionLevel } from '../motion-level';
import { mountCursor } from './cursor';
import { mountMagnetic } from './magnetic';
import { mountFlood } from './flood';
import { mountScramble } from './scramble';

export interface FxContext {
  level: MotionLevel;
  /** (hover: hover) and (pointer: fine) */
  finePointer: boolean;
}

export interface FxModule {
  name: string;
  /** Levels this effect runs at. `calm` keeps only a reduced entry (ruler, marquee). */
  levels: readonly MotionLevel[];
  desktopOnly: boolean;
  mount: () => () => void;
}

export const MODULES: readonly FxModule[] = [
  { name: 'cursor', levels: ['full'], desktopOnly: true, mount: mountCursor },
  { name: 'magnetic', levels: ['full'], desktopOnly: true, mount: mountMagnetic },
  { name: 'flood', levels: ['full', 'calm'], desktopOnly: false, mount: mountFlood },
  { name: 'scramble', levels: ['full'], desktopOnly: true, mount: mountScramble },
];

/** Which modules run for this context. Pure, exported for tests. */
export function selectModules(ctx: FxContext, modules: readonly FxModule[] = MODULES): FxModule[] {
  return modules.filter((m) => m.levels.includes(ctx.level) && (!m.desktopOnly || ctx.finePointer));
}

/** Mounts the right modules for the context and returns one dispose function. */
export function mountFx(ctx: FxContext, modules: readonly FxModule[] = MODULES): () => void {
  const disposers = selectModules(ctx, modules).map((m) => m.mount());
  return () => disposers.forEach((d) => d());
}
