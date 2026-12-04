/** Emits robots.txt and sitemap.xml with the public origin (VITE_SITE_URL) baked in at build time. */
import { loadEnv, type Plugin } from 'vite';
import { ROUTES, SITE_URL_DEFAULT } from '../src/content/site';

const trimOrigin = (url: string) => url.replace(/\/+$/, '');

export function robotsTxt(origin: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${trimOrigin(origin)}/sitemap.xml\n`;
}

export function sitemapXml(origin: string, paths: readonly string[]): string {
  const base = trimOrigin(origin);
  const urls = paths.map((p) => `  <url><loc>${base}${p}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function seoFiles(): Plugin {
  let origin = SITE_URL_DEFAULT;
  return {
    name: 'veyra:seo-files',
    configResolved(c) {
      origin = loadEnv(c.mode, c.envDir || c.root, 'VITE_').VITE_SITE_URL || SITE_URL_DEFAULT;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(origin) });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: sitemapXml(origin, [ROUTES.landing, ROUTES.reserve]),
      });
    },
  };
}
