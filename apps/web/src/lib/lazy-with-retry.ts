import { lazy } from 'react';
import type { ComponentType } from 'react';

const FLAG = 'veyra.chunkReload';

/** True for the errors browsers throw when a hashed chunk is gone after a deploy. */
export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk [\w-]+ failed|Unable to preload CSS/i.test(
    msg,
  );
}

/**
 * React.lazy with one guarded reload. After a deploy the old index.html can point at hashed chunks
 * that no longer exist (the host answers 404 or serves index.html). The first such failure in a
 * session reloads the page once to pick up the new manifest; if it fails again the error is
 * thrown so the route error boundary can show its calm panel instead of reload-looping.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same constraint as React.lazy
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = window.sessionStorage,
  reload: () => void = () => window.location.reload(),
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      storage.removeItem(FLAG);
      return mod;
    } catch (err) {
      if (isChunkLoadError(err) && storage.getItem(FLAG) !== '1') {
        storage.setItem(FLAG, '1');
        reload();
        // Keep Suspense pending while the page reloads.
        return new Promise<never>(() => {});
      }
      throw err;
    }
  });
}
