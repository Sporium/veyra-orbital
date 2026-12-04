import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERO, HERO_HEADLINE_TEXT } from '../src/content/copy';
import { HEAD_SCRIPT, HEAD_SCRIPT_HASH } from './head-script';
import {
  MARKERS,
  injectHeroStatic,
  inlineHashes,
  minifyCss,
  renderHeroStatic,
} from './prerender-hero';

const NOW = new Date('2026-12-02T12:00:00Z');
const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const bootCss = readFileSync(resolve(process.cwd(), 'src/styles/boot.css'), 'utf8');
const out = injectHeroStatic(indexHtml, { css: bootCss, now: NOW });

describe('hero prerender', () => {
  it('puts the real h1 text in the HTML, read from content/copy.ts', () => {
    const h1 = out.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    expect(h1).not.toBeNull();
    const text = (h1?.[1] ?? '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    expect(text).toBe(HERO_HEADLINE_TEXT);
    expect(text).toBe('Seven days above everything.');
  });

  it('renders subline, both CTAs with working hrefs, tag and the italic emphasis', () => {
    const html = renderHeroStatic(NOW);
    expect(html).toContain(HERO.subline);
    expect(html).toContain('href="/reserve"');
    expect(html).toContain('href="#journey"');
    expect(html).toContain(HERO.tag);
    expect(html).toContain('<em>above</em>');
  });

  it('has exactly one h1 and wraps it in #hero-static before #root', () => {
    expect(out.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(out.indexOf('id="hero-static"')).toBeGreaterThan(-1);
    expect(out.indexOf('id="hero-static"')).toBeLessThan(out.indexOf('id="root"'));
  });

  it('pins the countdown to the build date and keeps it static text', () => {
    expect(renderHeroStatic(NOW)).toContain('T− 4Y 102D');
  });

  it('keeps the decorative layers hidden from assistive tech', () => {
    const html = renderHeroStatic(NOW);
    expect(html.match(/aria-hidden="true"/g)?.length).toBeGreaterThanOrEqual(7);
    expect(html).toContain('aria-labelledby="hero-title"');
  });

  it('inlines the minified boot css and the head script, no markers left', () => {
    for (const m of Object.values(MARKERS)) expect(out).not.toContain(m);
    expect(out).toContain('@property --alt');
    expect(out).toContain(`<script>${HEAD_SCRIPT}</script>`);
    expect(out).not.toContain('/*');
  });

  it('stays under the 12 KB gz budget with room to spare (raw < 24 KB)', () => {
    expect(Buffer.byteLength(out)).toBeLessThan(24_000);
  });

  it('fails loudly when index.html lost a marker', () => {
    expect(() => injectHeroStatic('<html></html>', { css: '' })).toThrow(/marker/);
  });

  it('minifyCss drops comments and whitespace but keeps declarations', () => {
    expect(minifyCss('/* c */ a { color : red ; }\n b{ top:0 }')).toBe('a{color:red}b{top:0}');
  });

  it('publishes a stable CSP hash for the inline head script', () => {
    expect(HEAD_SCRIPT_HASH).toMatch(/^sha256-[A-Za-z0-9+/]+=*$/);
  });
});

describe('inlineHashes', () => {
  it('hashes inline scripts and styles, skipping external scripts', () => {
    const h = inlineHashes(
      '<style id="a">a{b:c}</style><script>1</script><script src="/x.js"></script>',
    );
    expect(h.style).toHaveLength(1);
    expect(h.script).toHaveLength(1);
  });
});
