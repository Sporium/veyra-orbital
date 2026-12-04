# @veyra/web

Vite + React 19 + TypeScript + Tailwind v4. Foundation for the landing and the reserve flow.

```
pnpm --filter @veyra/web dev        # http://localhost:5173, style guide at /_kit
pnpm --filter @veyra/web test       # vitest + testing library
pnpm --filter @veyra/web build      # tsc + vite build (prerenders the hero into index.html)
```

## Where things live

| Concern                                                   | File                                                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Tokens (colour, type, space, easing, duration)            | `src/styles/tokens.css`, mirrored in `src/lib/motion.ts`                                               |
| Fonts and metric-matched fallbacks                        | `src/styles/fonts.css`, `fallbacks.css` (generated: `pnpm fonts:fallbacks`), `scripts/subset-fonts.sh` |
| Motion level (`full` / `calm` / `reduced`)                | `src/lib/motion-level.ts`, `motion-context.tsx` (`useMotionLevel`), `<html data-motion>`               |
| One frame loop                                            | `src/lib/fx/ticker.ts` (never call `requestAnimationFrame` elsewhere)                                  |
| GSAP, ScrollTrigger, `motionScope`                        | `src/lib/gsap.ts`                                                                                      |
| Smooth scroll, `scrollToTarget`                           | `src/lib/scroll.ts`, `smooth-scroll.tsx`                                                               |
| fx chunk (cursor, magnetic; add new effects to `MODULES`) | `src/lib/fx/`                                                                                          |
| Hero prerender and boot CSS                               | `build/prerender-hero.tsx`, `src/sections/Hero/HeroStage.tsx`, `src/styles/boot.css`                   |
| Inline head script and CSP hash                           | `build/head-script.ts` (hashes in `dist/csp-hashes.json`)                                              |
| Copy and site facts                                       | `src/content/copy.ts`, `site.ts`                                                                       |
| API client                                                | `src/lib/api.ts`                                                                                       |
| Reserve flow (steps, idempotency, panels, success)        | `src/features/reserve/` (`state/idempotency.ts`, `state/submit.ts`, `ReservePage.tsx`)                 |
| Landing <-> /reserve page transition                      | `src/app/route-transition.ts` (wraps `router.navigate`)                                                |

## Rules

- The hero is static HTML. Never render the h1 in React; edit `content/copy.ts` and `HeroStage.tsx`.
- Animate transform, opacity and clip-path only. Every effect reads the motion level (CSS `data-motion` or `useMotionLevel`).
- Hand-written class names must not collide with Tailwind utilities (`.ring` did).
- `VITE_FX=off` drops the fx chunk (emergency calm site). `VITE_API_URL` sets the API origin.

## Bundle budget and headers

- The `/reserve` chunk is about 56 KB gzip (plus the shared 28 KB `@veyra/shared` chunk with zod). The reserve modules import the `@veyra/shared` barrel statically, so zod ships with the route. The budget is re-baselined for that cause; zod/mini was considered and rejected. The landing does not download zod: `getAvailability` (landing) only does a small structural check, and the strict schema path (`getAvailabilityStrict`) is used by the reserve flow.
- `pnpm build` emits `dist/_headers` (Cloudflare Pages / Netlify) and `dist/security-headers.inc` (included by `nginx.conf` in every location). The CSP hashes are computed from the final `index.html` (Vite re-minifies the inline boot CSS, so hashing the source would not match). `connect-src` uses the origin of `VITE_API_URL` at build time.
- `public/robots.txt` points at a placeholder sitemap host; set the real origin at deploy.
