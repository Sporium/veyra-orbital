import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Integration tests share one Postgres database, so files run one after another.
    fileParallelism: false,
  },
});
