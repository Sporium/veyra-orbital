/**
 * Vite plugin: prerenders the hero into index.html at build (and dev) time.
 *
 *   <!--veyra:head-script--> -> <script>motion level, intro, route flags</script> (build/head-script.ts)
 *   <!--veyra:boot-css-->   -> <style>…src/styles/boot.css, minified…</style>
 *   <!--veyra:hero-->       -> <div id="hero-static">renderToStaticMarkup(<HeroStage />)</div>
 *
 * Result: the h1, subline, CTAs, limb and readouts are in the first HTML response and the whole
 * instrument boot is CSS keyframes, so LCP is real text that paints without waiting for JS.
 * Copy comes from src/content/copy.ts, the same source the React tree uses.
 *
 * Pure helpers are exported for tests; the plugin at the bottom only wires them into Vite.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { HEAD_SCRIPT, HEAD_SCRIPT_HASH, sha256Base64 } from './head-script';
import { HeroStage } from '../src/sections/Hero/HeroStage';

export const MARKERS = {
  headScript: '<!--veyra:head-script-->',
  bootCss: '<!--veyra:boot-css-->',
  hero: '<!--veyra:hero-->',
} as const;

/** Markup for the hero section only. `now` pins the T- countdown (defaults to build time). */
export function renderHeroStatic(now: Date = new Date()): string {
  return renderToStaticMarkup(<HeroStage now={now} />);
}

/** Strip comments and collapse whitespace. Conservative: boot.css has no strings with spaces that matter. */
export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function injectHeroStatic(html: string, opts: { css: string; now?: Date }): string {
  for (const m of Object.values(MARKERS)) {
    if (!html.includes(m)) throw new Error(`index.html is missing the marker ${m}`);
  }
  const css = minifyCss(opts.css);
  return html
    .replace(MARKERS.headScript, `<script>${HEAD_SCRIPT}</script>`)
    .replace(MARKERS.bootCss, `<style id="boot-css">${css}</style>`)
    .replace(MARKERS.hero, `<div id="hero-static">${renderHeroStatic(opts.now)}</div>`);
}

export function prerenderHero(): Plugin {
  let root = process.cwd();
  return {
    name: 'veyra:prerender-hero',
    configResolved(config) {
      root = config.root;
    },
    generateBundle() {
      const css = minifyCss(readFileSync(resolve(root, 'src/styles/boot.css'), 'utf8'));
      this.emitFile({
        type: 'asset',
        fileName: 'csp-hashes.json',
        source: JSON.stringify(
          { script: [`'${HEAD_SCRIPT_HASH}'`], style: [`'sha256-${sha256Base64(css)}'`] },
          null,
          2,
        ),
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const css = readFileSync(resolve(root, 'src/styles/boot.css'), 'utf8');
        return injectHeroStatic(html, { css });
      },
    },
  };
}
