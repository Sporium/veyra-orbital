# Debate — Is docs/plan.md the right plan for the VEYRA ORBITAL test task?

2026-12-02 · subject: docs/plan.md (660 lines) · axes: approach, contract, correctness
Agents: 11 (3 challengers + 3 defenders in round 1, 1 + 1 in round 2, 1 judge... plus 2 extra counted in rounds) · rounds: 2 + judgement (approach only)

Deviations from the protocol, stated openly:
- Round 2 and judgement ran on `approach` only. On `contract` and `correctness` the two isolated defenders independently conceded the same weaknesses the challengers found, so those became agreed actions.
- One judge instead of three, because the only contested point (P-approach-3) was marginal.

## Decision
The plan's core survives: one shared zod package, row-lock capacity with a derived count, partial unique index, idempotency with request hash, a pure `journeyState(p)` driving both scrub and reduced-motion, lazy Earth with fallback. It needs concrete fixes in the transaction order, the idempotency key lifecycle, caching, proxy/CORS, validation ownership, art source, LCP and a priority cut-list.

## Actions — blocking (agreed by both sides or upheld)
- [ ] plan §4 step order — repeat the idempotency lookup AFTER `FOR UPDATE` (or take `pg_advisory_xact_lock` on the key first); re-read after ROLLBACK on 23505; add concurrency test "two parallel same-key requests on the last seat → 201 + 200" · P-correctness-1 (both defenders conceded independently)
- [ ] `/api/availability` caching — `no-store`/`no-cache`; client refetch bypasses HTTP cache; CABIN_SOLD_OUT body carries fresh `remaining` · P-correctness-2
- [ ] proxy/CORS — `TRUSTED_PROXY_HOPS`, client IP from X-Forwarded-For per Railway, CORS `allowHeaders: Idempotency-Key`, `exposeHeaders: Retry-After, Idempotent-Replayed, X-Request-Id`, `retryAfterSeconds` in 429 body · P-correctness-3
- [ ] units and price source — name units (`cabinsTotal`, `cabinsRemaining`, `pricePerCabinMinor`), shared `quoteTotalMinor`, single price source (catalog or DB seeded from catalog), fix the 201 example (760000000 vs per-cabin pricing) · P-contract-1
- [ ] age rule in shared schema — `makeReservationSchema({ launchDate })`, web builds step-3 resolver from the selected departure; on VALIDATION_FAILED jump to step owning `details[].path` · P-contract-2
- [ ] idempotency key lifecycle — `{ idempotencyKey, bodyHash }` in the draft; keep `request_hash` + 422; UI state for 422; hash over zod-normalised output · P-contract-3 / P-approach-3 (judge: DEFENDER)
- [ ] LCP — hero markup (h1, subline, CTAs) prerendered into `index.html`; CSS keyframe reveal starting 0–300 ms; GSAP takes over after mount; plan.md:451 claim corrected · P-approach-2 (defender conceded)
- [ ] art source — cabin cards and figurative journey objects become art-directed raster (AI-generated, transparent WebP cut-outs / graded stills) on the same `journeyState(p)` transforms; sky, limb, plasma stay code gradients · P-approach-1 (narrowed by defender)
- [ ] priority order and cut-list — never-cut / cut-first / cut-second tiers; hero and journey art get their own checkpoint · P-approach-4

## Actions — worth doing
- [ ] `@veyra/shared` consumed by the API at runtime: bundle API with tsup/esbuild (`noExternal`) or build shared; Railway root/context must include `packages/shared` · defender self-identified, deploy break
- [ ] Drizzle `date` columns as `mode: 'string'` (timezone shift on the 18/75 age boundary); define stored vs derived `departures.status`; define honeypot fake-201 shape
- [ ] error boundaries for lazy chunks (post-deploy hashed chunk 404 returns index.html) and WebGL context loss

## Open tradeoffs — need a human call
- **Where the raster art comes from.** Claude cannot generate raster images. Options: (A) the user generates stills in an image tool (Midjourney, Flux, etc.) from prompts the crew writes, ~1–2 h of the user's time, best look; (B) use the `image` skill if it has a working generator in this environment; (C) licensed/free photography (NASA public domain) + heavy grading, less cinematic, zero generation risk. Cost vs risk of looking cheap decided the narrowing.
- **Outcome-unknown after a lost response** (judge's blind spot): after a lost response, the user edits and resubmits with a fresh key and can hold two seats on two departures. (A) 422 returns the existing reservation's reference ("You already hold seat REF on Meridian"), small info leak mitigated by rate limit; (B) lock edits until a retry with the same key resolves, simpler but clumsier UX.

## The one thing
Write the draft Idempotency-Key lifecycle into the plan (created when, rotated when, what the UI does on 422), because the plan has a reachable 422 that no client handles.

## Debate log
### P-correctness-1 — retry gets CABIN_SOLD_OUT instead of replay · correctness · UPHELD (both defenders conceded)
### P-correctness-2 — availability HTTP cache vs refetch after sold-out · correctness · UPHELD
### P-correctness-3 — no IP source behind Railway proxy; CORS hides Retry-After · integration · UPHELD
### P-contract-1 — units and price sources · contract · UPHELD (contract defender conceded price source)
### P-contract-2 — age rule server-only · contract · UPHELD (defender: unspecified)
### P-contract-3 — key lifecycle and 422 without UI · contract · UPHELD
### P-approach-1 — hand-drawn SVG art · approach · NARROWED (cabins + objects raster; sky/limb/plasma code)
### P-approach-2 — SPA LCP · approach · CONCEDED by defender
### P-approach-3 — drop request_hash/422 · approach · DEFENDER (judge: 422 reachable via edit-after-lost-response, plan:334/539/550/552)
### P-approach-4 — no cut-list · approach · agreed (surfaced by defender's own pre-mortem)

## Blind spots
Fresh-key resubmit after 422 can create a second reservation on a different departure (unique index is on departure+email). Neither side closed it.

## Dropped as inadmissible
0 points.
