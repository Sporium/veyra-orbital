import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Pure catalog and money helpers without the zod schemas the barrel pulls in (landing stays small).
      '@veyra/shared/catalog': fileURLToPath(
        new URL('../../packages/shared/src/catalog.ts', import.meta.url),
      ),
      '@veyra/shared/money': fileURLToPath(
        new URL('../../packages/shared/src/money.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'build/**/*.test.{ts,tsx}'],
    css: false,
  },
});
