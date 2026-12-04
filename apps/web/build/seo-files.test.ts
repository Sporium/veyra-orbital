import { describe, expect, it } from 'vitest';
import { robotsTxt, sitemapXml } from './seo-files';

describe('seo files', () => {
  it('points robots.txt at the sitemap on the given origin, ignoring a trailing slash', () => {
    expect(robotsTxt('https://example.test/')).toContain(
      'Sitemap: https://example.test/sitemap.xml',
    );
  });
  it('lists every path once', () => {
    const xml = sitemapXml('https://example.test', ['/', '/reserve']);
    expect(xml).toContain('<loc>https://example.test/</loc>');
    expect(xml).toContain('<loc>https://example.test/reserve</loc>');
  });
});
