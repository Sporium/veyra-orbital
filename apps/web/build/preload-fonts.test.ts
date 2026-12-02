import { describe, expect, it } from 'vitest';
import { fontPreloadTags } from './preload-fonts';

describe('fontPreloadTags', () => {
  const bundle = [
    'assets/index-abc.js',
    'assets/newsreader-display-0uVjsU_w.woff2',
    'assets/newsreader-display-italic-BvRnoZMq.woff2',
    'assets/newsreader-text-DP_LluEs.woff2',
    'assets/geist-latin-wght-normal-BgDaEnEv.woff2',
    'assets/geist-mono-latin-wght-normal-XN7g48iV.woff2',
  ];

  it('preloads exactly the display roman and Geist Latin, as crossorigin fonts', () => {
    const tags = fontPreloadTags(bundle, '/');
    expect(tags.map((t) => t.attrs?.href)).toEqual([
      '/assets/newsreader-display-0uVjsU_w.woff2',
      '/assets/geist-latin-wght-normal-BgDaEnEv.woff2',
    ]);
    for (const t of tags) {
      expect(t.attrs).toMatchObject({
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        crossorigin: '',
      });
    }
  });

  it('skips fonts that are not in the bundle and honours a base path', () => {
    expect(fontPreloadTags(['assets/a.js'], '/')).toEqual([]);
    expect(fontPreloadTags(bundle, '/veyra/')[0]?.attrs?.href).toMatch(/^\/veyra\/assets\//);
  });
});
