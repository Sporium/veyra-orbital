import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { prerenderHero } from './build/prerender-hero';
import { preloadFonts } from './build/preload-fonts';
import { seoFiles } from './build/seo-files';

const src = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss(), prerenderHero(), preloadFonts(), seoFiles()],
  resolve: {
    alias: {
      '@': src,
      // Pure catalog and money helpers without the zod schemas the barrel pulls in (landing stays small).
      '@veyra/shared/catalog': fileURLToPath(
        new URL('../../packages/shared/src/catalog.ts', import.meta.url),
      ),
      '@veyra/shared/money': fileURLToPath(
        new URL('../../packages/shared/src/money.ts', import.meta.url),
      ),
    },
  },
  server: { port: 5173, strictPort: false },
  build: { target: 'es2022', sourcemap: false },
});
