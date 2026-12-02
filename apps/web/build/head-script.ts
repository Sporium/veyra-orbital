/**
 * The inline head script. Runs before first paint, so CSS never flashes the wrong motion level:
 *   - applies motion-level steps 1-3 (?motion=, prefers-reduced-motion, ?calm=1) to <html data-motion>.
 *     Same storage keys as src/lib/motion-level.ts; head-script.test.ts keeps the two in agreement.
 *   - sets data-intro="short" when this session has already seen the boot (sessionStorage.veyraIntro).
 *   - sets data-route="app" on any route but "/", so a direct load of /reserve never shows the hero.
 * Roughly 600 bytes. Its sha256 is emitted to dist/csp-hashes.json for the CSP script-src.
 */
import { createHash } from 'node:crypto';

export const HEAD_SCRIPT =
  `(function(d,l){try{var e=d.documentElement,s=sessionStorage,q=new URLSearchParams(l.search),m=q.get('motion'),L=['full','calm','reduced'];
if(L.indexOf(m)>-1)s.setItem('veyra.motion',m);
if(q.get('calm')==='1')s.setItem('veyra.calm','1');
m=s.getItem('veyra.motion');
if(L.indexOf(m)<0)m=matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced':s.getItem('veyra.calm')==='1'?'calm':'';
if(m)e.dataset.motion=m;
if(s.getItem('veyraIntro'))e.dataset.intro='short';
if(l.pathname!=='/')e.dataset.route='app'}catch(_){}})(document,location)`.replace(/\n/g, '');

export const sha256Base64 = (text: string): string =>
  createHash('sha256').update(text).digest('base64');

export const HEAD_SCRIPT_HASH = `sha256-${sha256Base64(HEAD_SCRIPT)}`;
