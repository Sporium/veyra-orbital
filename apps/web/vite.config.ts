import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { prerenderHero } from './build/prerender-hero';

const src = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss(), prerenderHero()],
  resolve: { alias: { '@': src } },
  server: { port: 5173, strictPort: false },
  build: { target: 'es2022', sourcemap: false },
});
