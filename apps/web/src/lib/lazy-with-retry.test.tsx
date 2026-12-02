import { Suspense } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RouteErrorBoundary } from '../app/RouteErrorBoundary';
import { MemoryRouter } from 'react-router';
import { isChunkLoadError, lazyWithRetry } from './lazy-with-retry';

const memStorage = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};
const chunkError = () => new TypeError('Failed to fetch dynamically imported module: /assets/x.js');

describe('isChunkLoadError', () => {
  it('recognises the browser messages', () => {
    expect(isChunkLoadError(chunkError())).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('boom'))).toBe(false);
  });
});

describe('lazyWithRetry', () => {
  it('renders the module when the import works and clears the flag', async () => {
    const storage = memStorage();
    storage.setItem('veyra.chunkReload', '1');
    const Page = lazyWithRetry(
      () => Promise.resolve({ default: () => <p>loaded</p> }),
      storage,
      vi.fn(),
    );
    render(
      <Suspense fallback="wait">
        <Page />
      </Suspense>,
    );
    await screen.findByText('loaded');
    expect(storage.getItem('veyra.chunkReload')).toBeNull();
  });

  it('reloads exactly once on a chunk failure, then surfaces the error to the boundary', async () => {
    const storage = memStorage();
    const reload = vi.fn();
    const mk = () => lazyWithRetry(() => Promise.reject(chunkError()), storage, reload);

    const First = mk();
    render(
      <Suspense fallback="wait">
        <First />
      </Suspense>,
    );
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(storage.getItem('veyra.chunkReload')).toBe('1');

    // Second failure in the same session: no reload loop, the calm panel shows.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Second = mk();
    render(
      <MemoryRouter>
        <RouteErrorBoundary>
          <Suspense fallback="wait">
            <Second />
          </Suspense>
        </RouteErrorBoundary>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not load/i);
    expect(screen.getByRole('button', { name: /reload/i })).toBeInTheDocument();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
