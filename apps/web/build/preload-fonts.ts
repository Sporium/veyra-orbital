/**
 * Preloads the two LCP-critical fonts: the Newsreader display cut (hero h1) and Geist Latin.
 * Filenames are hashed by Vite, so the tags are generated from the bundle at build time.
 * Budget (plan §10): both together <= 90 KB woff2. The italic, text cut and Geist Mono are not
 * preloaded; they load with font-display: swap behind metric-matched fallbacks.
 */
import type { HtmlTagDescriptor, Plugin } from 'vite';

const PRELOAD = [
  /(^|\/)newsreader-display-[\w-]+\.woff2$/,
  /(^|\/)geist-latin-wght-normal-[\w-]+\.woff2$/,
];

export function fontPreloadTags(fileNames: readonly string[], base = '/'): HtmlTagDescriptor[] {
  return PRELOAD.flatMap((re) => {
    const file = fileNames.find((f) => re.test(f));
    return file
      ? [
          {
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              // Fonts are always fetched in CORS mode, even same-origin: without this the preload is wasted.
              crossorigin: '',
              href: `${base}${file}`,
            },
            injectTo: 'head-prepend',
          } satisfies HtmlTagDescriptor,
        ]
      : [];
  });
}

export function preloadFonts(): Plugin {
  let base = '/';
  return {
    name: 'veyra:preload-fonts',
    configResolved(c) {
      base = c.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (ctx.bundle) return fontPreloadTags(Object.keys(ctx.bundle), base);
        // Dev server: the source file is served as-is.
        return [...fontPreloadTags(['src/fonts/newsreader-display.woff2'], base)];
      },
    },
  };
}
