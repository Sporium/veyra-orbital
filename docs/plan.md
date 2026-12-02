# VEYRA ORBITAL: Architecture and Delivery Plan

Status: v2, revised after the adversarial debate (`docs/reviews/2026-12-02-plan-debate.md`), awaiting approval. Author: architect. Source brief: `docs/BRIEF.md`.
Timebox: 72 h (the brief's deadline). The plan keeps scope small enough to finish polish, deploy, AI_NOTES and the video inside that window.

Context that shaped the choices: NexaPay's own stack (from the vacancy) is React, Vite, Tailwind, shadcn/Radix, Framer Motion, Three.js, TanStack Query, RHF + Zod, Node, Postgres, Drizzle, Railway, Cloudflare, Vitest/Playwright. They are a payments company, so idempotency, integer money and transactional correctness will be read with expert eyes. Where it costs nothing, the plan uses their tools so the 30-minute live-change call happens in a codebase they already know.

## Recorded human answers (fixed decisions for all agents)

- **Runtime and DB:** everything runs in Docker (`docker compose up`: web, api, postgres with a named volume, migrations on start). PostgreSQL is local in Docker for dev and tests.
- **Public URL (Q1):** the same Docker images are deployed to a free host (Railway, Fly or Render) with a hosted Postgres (Neon) if the host needs one. Host is picked at the hour-12 checkpoint; it must not block building.
- **Currency:** virtual coins, Veyra Credits (VC), VC 2.45M / 3.8M / 6.2M per cabin, integer minor units.
- **Earth (Q4):** NASA Blue Marble / Black Marble public-domain textures.
- **Repo (Q5):** public repo named `veyra-orbital`. Clock started: 2026-12-02 21:55 EET (user: "го зараз"; 72 h deadline from then).
- **Raster art (Q6): option C.** NASA public-domain photos plus a heavy shared grade. Cabins stay code (code-gradient window slice in a hairline room outline). No AI image generation, no `image` skill, no API key.
- **Lost response (Q7): option A.** Key kept across edits; 422 returns the existing reservation reference, departure and cabin (no personal data); UI offers "Keep this reservation".
- **Commits:** small and separate, one concern each, usually under ~150 changed lines, always building; no squash; expect 70+ commits.
- **Approval:** given by the user ("го зараз") at 2026-12-02 21:55 EET.

## Changelog v2

One line per change, with the debate point it answers.

- **§4 transaction order.** The idempotency lookup runs again after `FOR UPDATE`, and a 23505 on the key triggers ROLLBACK and then a re-read. New concurrency test: two parallel same-key requests on the last seat give 201 + 200 (P-correctness-1).
- **§4 `/availability`.** It now sends `no-store`, and the client refetch bypasses the HTTP cache. The `CABIN_SOLD_OUT` body carries fresh `cabinsRemaining` for every cabin on that departure (P-correctness-2).
- **§3/§4 proxy and CORS.** Added `TRUSTED_PROXY_HOPS` and a `lib/client-ip.ts` that reads X-Forwarded-For from the right, with a spoof test. CORS now allows the `Idempotency-Key` header and exposes `Retry-After`, `Idempotent-Replayed` and `X-Request-Id`. The 429 body carries `retryAfterSeconds` (P-correctness-3).
- **§3/§4 units and price.** Fields are now named `cabinsTotal`, `cabinsRemaining` and `pricePerCabinMinor`. Price is per cabin. One `quoteTotalMinor` lives in `@veyra/shared/quote.ts`. The catalog is the authored source, the seed copies it, and the DB is the runtime authority. The 201 example now reads `totalMinor: 380000000` (P-contract-1).
- **§3/§4/§5 age rule.** It moves into the shared `makeReservationSchema({ launchDate })`. The web builds its step-3 resolver from the selected departure. On `VALIDATION_FAILED` the UI jumps to the step that owns `details[].path`, via `stepForPath` (P-contract-2).
- **§4/§9/storyboard idempotency key lifecycle.** The draft stores `{ idempotencyKey, bodyHash, lastOutcome }`. The key rotates only when the normalised body changes after a definitive outcome. The 422 now has a body and a UI state. The hash covers the zod-normalised output (P-contract-3, P-approach-3).
- **§8 decision.** `request_hash` + 422 stays, with the judge's reasoning recorded (P-approach-3, judge: DEFENDER).
- **§7 lost response.** The outcome-unknown case after a lost response (the judge's blind spot) is now an explicit human choice between options A and B. The plan works under either, and the differences are listed (blind spot).
- **§3/§5/§10 LCP.** Hero h1, subline and CTAs are prerendered as static HTML into `index.html` at build time. A CSS keyframe reveal starts at 0–300 ms, and GSAP takes over after mount. The false claim "LCP not delayed by JS" is corrected, and the Lighthouse targets are restated as realistic floors (P-approach-2).
- **Design System art source.** Cabin cards and figurative journey objects (capsule, chutes, station, spaceport) become art-directed raster layers driven by the same `journeyState(p)` transforms. Sky, limb, exhaust and plasma stay code gradients. Added an exact asset inventory, one prompt template, one shared grade and a `build-art` script. The source of the stills goes to the human (§7 Q6) (P-approach-1).
- **§6 priority.** Added a ranked cut-list (never-cut, cut-first, cut-second) and hard checkpoints, including "journey + cabin art final by hour 36" (P-approach-4).
- **§3/§12 deploy.** The API is bundled with tsup (`noExternal: ['@veyra/shared']`). The Railway service root is the repo root, so `packages/shared` is in the build context (worth doing: deploy break).
- **§4 DB.** Drizzle `date` columns use `mode: 'string'`. Stored `departures.status` (`open|closed`) is now separate from the derived `sold_out`. The honeypot fake-201 shape is defined (worth doing).
- **§3/§5 resilience.** Added error boundaries for lazy chunks, with one guarded reload when a hashed chunk 404s after a deploy, and WebGL context-loss handling that falls back to the static Earth (worth doing).
- **Design System skill protocol.** For each section, the plan now names which skill the developer must invoke before building and which skill visual-qa reviews with. Commits record the skills used (user request).
- **§5 work units.** Renumbered to 48 commits, with the new tests, prerender, art pipeline, art and error-boundary commits.

---

## 1. Goal

A visitor gets a calm, cinematic launch site for VEYRA ORBITAL that makes them want a seat within 10 seconds. They can rotate a live Earth to see what they would see from the station, and reserve a seat through a four-step flow. The reservation is validated, protected against duplicates, retries and capacity overbooking, and stored in Postgres behind our own Node API.

## 2. Affected Areas

- [x] `packages/shared`: zod schemas (including the age-rule factory), catalog (cabins/tiers, prices), quote, canonical JSON, error codes, shared types. Single source of truth for web and API.
- [x] `apps/api`: Hono on Node 22, Drizzle + `pg`, SQL migrations, seed, Vitest, tsup bundle.
- [x] `apps/web`: Vite + React 19 + TS + Tailwind v4, GSAP/ScrollTrigger + Lenis, Motion, R3F, TanStack Query, RHF, build-time hero prerender, raster art pipeline.
- [x] `infra/deploy`: Cloudflare Pages (web), Railway (API; Render as fallback), Neon (Postgres), GitHub Actions CI.
- [x] `docs`: README, AI_NOTES.md, CLAUDE.md (repo rules for Claude), this plan.

## 3. Files to Change (all new)

```
veyra-orbital/
├─ package.json                      # root scripts: dev, build, test, lint, typecheck (pnpm -r)
├─ pnpm-workspace.yaml               # apps/*, packages/*
├─ tsconfig.base.json                # strict, noUncheckedIndexedAccess, verbatimModuleSyntax
├─ eslint.config.js / .prettierrc    # flat config, react-hooks, jsx-a11y
├─ .nvmrc (22) / .editorconfig / .gitignore (incl. .worktrees/, apps/web/art-src/masters/)
├─ docker-compose.yml                # local postgres:17 for dev + integration tests
├─ CLAUDE.md                         # repo rules for Claude, incl. the skill protocol (quoted in AI_NOTES)
├─ AI_NOTES.md                       # grown incrementally, see §11
├─ README.md                         # run, architecture sketch, live URLs, decisions, Lighthouse scores
├─ .github/workflows/ci.yml          # lint, typecheck, unit, api integration (postgres service), build, size budget
├─ .github/workflows/keepalive.yml   # only if Render fallback is used (pings /api/health)
├─ packages/shared/
│  ├─ package.json                   # "@veyra/shared", exports src (TS source, no build step; API bundles it via tsup)
│  └─ src/
│     ├─ index.ts
│     ├─ catalog.ts                  # cabins = tiers (code, name, pricePerCabinMinor, capacityGuests, features), experiences
│     ├─ money.ts                    # integer minor units + formatCredits()
│     ├─ quote.ts                    # quoteTotalMinor({ pricePerCabinMinor, guests }) — the ONE pricing rule
│     ├─ age.ts                      # ageOn(dob, onDate) on YYYY-MM-DD strings, no Date/timezone; Feb-29 rule
│     ├─ canonical.ts                # canonicalJson(value): sorted keys, no undefined — input to request hash
│     ├─ schemas/reservation.ts      # reservationBaseSchema, makeReservationSchema({ launchDate }), per-step
│     │                              #   sub-schemas from the factory, stepForPath(path) -> 1|2|3, response schema
│     ├─ schemas/availability.ts     # availabilityResponseSchema (cabinsTotal, cabinsRemaining, pricePerCabinMinor)
│     ├─ errors.ts                   # ErrorCode union + apiErrorSchema (discriminated per code: sold-out, 422, 429 payloads)
│     ├─ schemas/reservation.test.ts # incl. age-factory boundaries
│     └─ quote.test.ts / age.test.ts / canonical.test.ts
├─ apps/api/
│  ├─ package.json / tsconfig.json / vitest.config.ts / drizzle.config.ts
│  ├─ tsup.config.ts                 # entries server.ts, db/migrate.ts, db/seed.ts; noExternal ['@veyra/shared']; node22 esm
│  ├─ railway.json (or render.yaml)  # build/start/healthcheck; service root = repo root, watch apps/api + packages/shared
│  ├─ drizzle/0000_init.sql          # generated by drizzle-kit, reviewed by hand, committed
│  ├─ drizzle/0001_constraints.sql   # hand-written: CHECKs, partial unique index, lower(email) index
│  └─ src/
│     ├─ server.ts                   # Node entry (@hono/node-server), graceful shutdown
│     ├─ app.ts                      # createApp(deps): pure composition, testable without a port
│     ├─ env.ts                      # zod-parsed env (DATABASE_URL, CORS_ORIGINS, PORT, NODE_ENV, GIT_SHA,
│     │                              #   TRUSTED_PROXY_HOPS default 1)
│     ├─ db/client.ts                # pg Pool + drizzle instance
│     ├─ db/schema.ts                # drizzle table definitions; date columns mode: 'string'
│     ├─ db/migrate.ts               # runs drizzle migrations at deploy (pre-start)
│     ├─ db/seed.ts                  # departures 2031–2032 + cabin inventory, prices copied from catalog (idempotent upsert)
│     ├─ middleware/request-id.ts
│     ├─ middleware/rate-limit.ts    # fixed-window in-memory, keyed by clientIp + route; Retry-After + retryAfterSeconds
│     ├─ middleware/errors.ts        # AppError -> { error: {...} }, zod -> VALIDATION_FAILED
│     ├─ routes/health.ts
│     ├─ routes/availability.ts      # Cache-Control: no-store
│     ├─ routes/reservations.ts      # header checks, base parse, departure load, factory parse, honeypot, hash
│     ├─ services/availability.ts    # derives sold_out; also used for CABIN_SOLD_OUT fresh counts
│     ├─ services/reservations.ts    # THE transaction: fast path, row lock, idempotency re-check, capacity, insert
│     ├─ lib/client-ip.ts            # XFF parsing with TRUSTED_PROXY_HOPS, fallback to socket address
│     ├─ lib/reference.ts            # VO-31-XXXXXX, Crockford base32
│     ├─ lib/request-hash.ts         # sha256(canonicalJson(normalised input without honeypot))
│     └─ test/ (helpers.ts, health.test.ts, availability.test.ts, reservations.test.ts, concurrency.test.ts,
│               client-ip.test.ts, cors.test.ts, seed-catalog.test.ts)
└─ apps/web/
   ├─ package.json / vite.config.ts / tsconfig.json / index.html
   ├─ build/prerender-hero.tsx       # Vite plugin (transformIndexHtml): renderToStaticMarkup(<HeroCopy/>) from
   │                                 #   content/copy.ts into <div id="hero-static"> before #root
   ├─ scripts/build-art.mjs          # sharp pipeline: crop, apply art-src/grade.json, export AVIF/WebP sizes, size check
   ├─ art-src/PROMPTS.md             # shared prompt template + per-asset subject lines + provenance (tool, date)
   ├─ art-src/grade.json             # the one grade applied to every raster asset
   ├─ art-src/masters/               # gitignored full-res generated/sourced masters
   ├─ public/_headers, public/favicon.svg, public/og.jpg, public/robots.txt
   ├─ public/textures/earth-day.webp, earth-night.webp, earth-clouds-spec.webp   # NASA public domain, 2048x1024
   ├─ public/img/earth-fallback.avif/.webp                                       # static render of the scene
   ├─ public/art/journey/*.webp, public/art/cabins/*.{avif,webp}                 # see Design System › Raster asset inventory
   ├─ e2e/reserve.spec.ts (Playwright: happy path, validation path, sold-out recovery)
   └─ src/
      ├─ main.tsx / App.tsx           # routes: "/" (landing) and "/reserve" (lazyWithRetry), RouteErrorBoundary
      ├─ app/RouteErrorBoundary.tsx   # calm error panel + reload; catches lazy-chunk failures
      ├─ lib/lazy-with-retry.ts       # dynamic import failure (hashed chunk 404 -> index.html) -> one guarded reload
      ├─ lib/hero-static.ts           # adopts #hero-static nodes: delegated CTA clicks -> router, hands nodes to GSAP
      ├─ styles/tokens.css            # @theme tokens (colour, type, space, ease, duration)
      ├─ styles/global.css            # base, focus ring, selection, grain overlay, hero keyframes, reduced-motion overrides
      ├─ lib/motion.ts                # EASE, DUR constants mirrored from tokens for GSAP/Motion
      ├─ lib/gsap.ts                  # registers ScrollTrigger once, gsap.matchMedia helpers
      ├─ lib/smooth-scroll.tsx        # Lenis provider, ScrollTrigger sync, off when reduced motion; init after first paint
      ├─ lib/use-prefers-reduced-motion.ts / use-in-view.ts / use-gpu-tier.ts
      ├─ lib/api.ts                   # typed fetch (cache: 'no-store' for GETs), parses with shared schemas, maps ApiError
      ├─ content/copy.ts, faq.ts, experiences.ts, journey.ts   # all copy in one place (also read by prerender-hero)
      ├─ components/ui/               # Button, LinkButton, Tag (mono), Field, RadioCard, Stepper, Spinner, Accordion (Radix)
      ├─ components/layout/Nav.tsx, Footer.tsx, SkipLink.tsx, Grain.tsx
      ├─ components/media/ArtImage.tsx # <picture> with AVIF/WebP, width/height, decoding=async, lazy, srcset
      ├─ sections/Hero/HeroCopy.tsx (pure, SSR-safe, no hooks), Hero.tsx, Horizon.tsx (CSS/SVG limb), Starfield.tsx (canvas 2D)
      ├─ sections/Manifesto.tsx
      ├─ sections/Journey/Journey.tsx, journeyState.ts (pure p -> frame), JourneyArt.tsx (raster layers + code light),
      │                   JourneyPlaceholders.tsx (code silhouettes, fallback until/if raster misses checkpoint), Telemetry.tsx
      ├─ sections/Station/Cabins.tsx, CabinCard.tsx (graded raster still), Experiences.tsx
      ├─ sections/Earth/EarthSection.tsx (lazy gate), EarthErrorBoundary.tsx, EarthScene.tsx (R3F, lazy chunk,
      │                  webglcontextlost -> fallback), shaders/*.glsl, orbit.ts, viewpoints.ts, EarthFallback.tsx
      ├─ sections/Missions.tsx, Faq.tsx, FinalCta.tsx
      └─ features/reserve/
         ├─ ReservePage.tsx, reserveReducer.ts (step state), draftStorage.ts (sessionStorage:
         │     { values, idempotencyKey?, bodyHash?, lastOutcome: 'none'|'unknown'|'rejected' })
         ├─ idempotency.ts            # bodyHashOf(values, launchDate) via crypto.subtle; keyFor(draft, hash) rotation rule
         ├─ useAvailability.ts, useCreateReservation.ts (TanStack Query)
         ├─ steps/StepDeparture.tsx, StepCabin.tsx, StepGuests.tsx, StepReview.tsx
         └─ Success.tsx, ErrorPanel.tsx, AlreadyHeldPanel.tsx (422 state)
```

New dev dependencies (no runtime cost): `tsup` (api), `sharp` (web, art script only). No new runtime dependencies.

## 4. API Contract

Base URL: `https://<api-host>/api`. JSON only. No auth: the endpoints are public by design. Abuse is limited by the CORS allowlist, rate limit, body size limit, honeypot and idempotency. Every response carries `X-Request-Id`. Security headers come from `hono/secure-headers`.

**Caching:** `Cache-Control: no-store` on every API response, including `/availability`. The client also fetches GETs with `cache: 'no-store'`, so a refetch after `CABIN_SOLD_OUT` can never return a stale HTTP-cached copy. TanStack Query's in-memory `staleTime` (15 s) is the only cache.

**CORS (hono/cors):**
- `origin`: the exact list from `CORS_ORIGINS`
- `allowMethods`: `GET, POST, OPTIONS`
- `allowHeaders`: `Content-Type, Idempotency-Key`
- `exposeHeaders`: `Retry-After, Idempotent-Replayed, X-Request-Id`
- `maxAge`: 600
- `credentials`: false

`cors.test.ts` asserts the preflight and exposed headers.

**Client IP (rate-limit key):** `lib/client-ip.ts`.
- Takes the X-Forwarded-For list and picks the entry `TRUSTED_PROXY_HOPS` positions from the right. The default is 1 for Railway's single edge proxy.
- Left-most entries are client-controlled and never trusted.
- Falls back to the socket address (`getConnInfo`) when the header is missing or shorter than the hop count.
- On first deploy, `/api/health` logs the resolved IP once, so it can be compared with the caller's real IP. `client-ip.test.ts` covers the spoofed-left-entry case.

**Error shape (all non-2xx):**
```json
{ "error": { "code": "VALIDATION_FAILED", "message": "Some fields need attention.",
  "details": [{ "path": "lead.dateOfBirth", "message": "Guests must be 18 or older on launch day." }],
  "requestId": "01JE..." } }
```
`ErrorCode` lives in `packages/shared/src/errors.ts`:

| Code | Status |
|---|---|
| `VALIDATION_FAILED` | 400 |
| `IDEMPOTENCY_KEY_MISSING` | 400 |
| `UNSUPPORTED_MEDIA_TYPE` | 415 |
| `PAYLOAD_TOO_LARGE` | 413 |
| `DEPARTURE_NOT_FOUND` | 404 |
| `DEPARTURE_CLOSED` | 409 |
| `CABIN_SOLD_OUT` | 409 |
| `DUPLICATE_RESERVATION` | 409 |
| `IDEMPOTENCY_KEY_REUSED` | 422 |
| `RATE_LIMITED` | 429 |
| `NOT_FOUND` | 404 |
| `INTERNAL` | 500 |
| `SERVICE_UNAVAILABLE` | 503 |

`apiErrorSchema` is a discriminated union on `code`, so the codes below carry typed extra fields.

- **429 `RATE_LIMITED`**: the `Retry-After: 42` header plus `"retryAfterSeconds": 42` in `error`.
  ```json
  { "error": { "code": "RATE_LIMITED", "message": "Too many attempts. Try again shortly.", "retryAfterSeconds": 42, "requestId": "01JE..." } }
  ```
- **409 `CABIN_SOLD_OUT`**: fresh counts read inside the failing transaction (the requested cabin is under lock, the others are a READ COMMITTED snapshot):
  ```json
  { "error": { "code": "CABIN_SOLD_OUT", "message": "That cabin just sold out.", "requestId": "01JE...",
    "departureId": "8d1f...uuid", "cabin": "zenith",
    "cabins": [ { "cabin": "horizon", "cabinsRemaining": 2 }, { "cabin": "meridian", "cabinsRemaining": 0 },
                { "cabin": "zenith", "cabinsRemaining": 0 } ] } }
  ```
  The web writes these into the TanStack cache (`setQueryData`) right away, then refetches with `no-store`.
- **422 `IDEMPOTENCY_KEY_REUSED`**: the shape depends on human decision Q7 (§7).
  - Option A (recommended): includes the existing reservation's non-PII summary.
    ```json
    { "error": { "code": "IDEMPOTENCY_KEY_REUSED", "message": "This request was already completed with different details.",
      "requestId": "01JE...",
      "existing": { "reference": "VO-31-7K2Q9M", "status": "held", "departureCode": "VO-31-03",
                    "launchDate": "2031-03-14", "cabin": "meridian", "guests": 2 } } }
    ```
  - Option B: the same body without `existing`.
  - In both options, no names, email, DOB or totals are returned. Only the holder of the random UUID key can trigger it, and the POST rate limit applies.

### `GET /api/health`
- 200 `{ "status": "ok", "db": "ok", "version": "<git sha>", "time": "2026-..." }`.
- 503 `{ "status": "degraded", "db": "down", ... }` when `select 1` fails within 1 s.
- The web app calls it on landing load to pre-warm the API.

### `GET /api/availability`
`Cache-Control: no-store`. Rate limit 60/min/IP.
```json
{
  "generatedAt": "2026-12-08T10:00:00.000Z",
  "currency": "VC",
  "departures": [
    {
      "id": "8d1f...uuid", "code": "VO-31-03", "launchDate": "2031-03-14", "returnDate": "2031-03-21",
      "status": "open",
      "cabins": [
        { "cabin": "horizon",  "cabinsTotal": 4, "cabinsRemaining": 2, "pricePerCabinMinor": 245000000 },
        { "cabin": "meridian", "cabinsTotal": 2, "cabinsRemaining": 0, "pricePerCabinMinor": 380000000 },
        { "cabin": "zenith",   "cabinsTotal": 1, "cabinsRemaining": 1, "pricePerCabinMinor": 620000000 }
      ]
    }
  ]
}
```
- **`status`:** derived in the response as one of `open`, `closed` or `sold_out`. Stored `departures.status` is only `open` or `closed`. `sold_out` means stored `open` with every `cabinsRemaining` at 0. It is never stored, so it cannot drift.
- **`cabinsRemaining`:** `cabinsTotal` minus active (non-cancelled) reservations for that departure and cabin.
- **Money:** integer minor units, 100 per VC.
- **Price:** per cabin. One or two guests share a cabin at the same price.
- **Display names and capacity** (`capacityGuests`) come from `catalog.ts`.

**Price source:**
- `catalog.ts` is the authored source.
- `seed.ts` copies `pricePerCabinMinor` into `departure_cabins.price_minor`.
- At runtime the DB row locked in the transaction is the authority.
- `seed-catalog.test.ts` asserts that seeded prices equal the catalog.
- The landing's tier prices read the catalog. `/reserve` reads `/availability`.

### `POST /api/reservations`
Headers: `Content-Type: application/json` (else 415), `Idempotency-Key: <uuid v4>` (else 400). Body ≤ 8 KB (else 413). Rate limit 5/min and 20/h per client IP.

Request:
```json
{
  "departureId": "8d1f...uuid",
  "cabin": "meridian",
  "guests": 2,
  "lead":      { "firstName": "Ada", "lastName": "Lind", "email": "ada@lind.se", "phone": "+46701234567",
                 "country": "SE", "dateOfBirth": "1980-04-02" },
  "companion": { "firstName": "Jon", "lastName": "Lind", "dateOfBirth": "1982-09-11" },
  "notes": "Vegetarian.",
  "consent": { "terms": true, "medicalScreening": true },
  "website": ""
}
```
Field rules (shared zod; `reservationBaseSchema` for shape, `makeReservationSchema({ launchDate })` adds the age rule):
- `cabin` is an enum.
- `guests` is 1 or 2 and must be ≤ the cabin's `capacityGuests`.
- `companion` is required if and only if `guests` = 2.
- Names are 1–60 characters, trimmed, letters/space/-/'.
- `email` is RFC-ish and lower-cased.
- `phone` is optional E.164.
- `country` is ISO 3166-1 alpha-2.
- Dates are `YYYY-MM-DD` strings end to end. They are never turned into `Date` objects, so there are no timezone shifts on the 18/75 boundary.
- `notes` is ≤ 500 characters.
- Both `consent` flags must be literal `true`.
- **Age** (factory, shared by web and API): every guest's `ageOn(dob, launchDate)` must be 18–75 inclusive. A Feb-29 birthday counts as Mar 1 in non-leap years. The error paths are `lead.dateOfBirth` and `companion.dateOfBirth`.
- Unknown keys are rejected (`.strict()`).
- `website` is a honeypot: any string up to 200 characters. If it is non-empty, the API returns a fake 201 and inserts nothing (see the response list below).

**Request handling order in `routes/reservations.ts`:**
1. Content-type, size and key checks.
2. `reservationBaseSchema.parse`, which gives 400 on failure.
3. Load the departure by id without a lock, which gives 404 if it is missing.
4. `makeReservationSchema({ launchDate }).parse`. This gives 400 with `details[].path`, which the web maps to a step via `stepForPath`.
5. Honeypot check.
6. `requestHash = sha256(canonicalJson(normalisedOutput minus website))`. The hash covers the zod output (trimmed, lower-cased email), not the raw bytes, so whitespace or key order never cause a false 422.
7. `createReservation`.

**Capacity and idempotency algorithm** (`services/reservations.ts`, READ COMMITTED):
1. **Fast path, no transaction.** `select ... from reservations where idempotency_key = $key`.
   - If found with an equal `request_hash`: 200 replay of the stored row.
   - If found with a different hash: 422.
2. **`BEGIN`.**
3. **Lock.** `select dc.total, dc.price_minor, d.status from departure_cabins dc join departures d ... where dc.departure_id = $1 and dc.cabin = $2 FOR UPDATE OF dc`.
   - If there is no row: ROLLBACK, 404.
   - This serialises every booking for that cabin row.
4. **Re-check idempotency after the lock.** Repeat the step-1 lookup. Under READ COMMITTED each statement takes a fresh snapshot, so a same-key request that committed while we waited is now visible.
   - If found: ROLLBACK, then 200 replay or 422. Without this re-check, a retry that queued behind its own first attempt would see the seat taken and wrongly get `CABIN_SOLD_OUT`.
5. **Departure status.** If the stored status is not `open`: ROLLBACK, 409 `DEPARTURE_CLOSED`.
6. **Capacity.** `count(*)` of active reservations for the departure and cabin. If ≥ `total`: read fresh `cabinsRemaining` for all cabins of the departure, ROLLBACK, 409 `CABIN_SOLD_OUT` with that body.
7. **Price.** `totalMinor = quoteTotalMinor({ pricePerCabinMinor: price_minor, guests })`, using the locked row.
8. **`INSERT`.** On `23505`:
   - On `reservations_idempotency_key_key` (the same key on a different cabin row, so step 3 did not serialise it): **ROLLBACK first** (the transaction is aborted), then re-read by key on a fresh statement, then 200 replay or 422.
   - On `reservations_active_email_per_departure`: ROLLBACK, 409 `DUPLICATE_RESERVATION`.
9. **`COMMIT`**, then 201.

There is one cabin booking per reservation, and `guests` occupy that one cabin.

**Responses:**
- `201` new. `totalMinor` = Meridian's `pricePerCabinMinor`, because price is per cabin:
  ```json
  { "reservation": { "id": "3c9e...uuid", "reference": "VO-31-7K2Q9M", "status": "held",
    "departure": { "code": "VO-31-03", "launchDate": "2031-03-14", "returnDate": "2031-03-21" },
    "cabin": "meridian", "guests": 2, "totalMinor": 380000000, "currency": "VC",
    "leadEmail": "ada@lind.se", "createdAt": "2026-12-08T10:01:12.345Z" } }
  ```
- `200` replay (same key, same hash): the same body built from the stored row, plus `Idempotent-Replayed: true`.
- `422 IDEMPOTENCY_KEY_REUSED`: same key, different hash. Body as above.
- `409 CABIN_SOLD_OUT` (with fresh counts), `409 DUPLICATE_RESERVATION` (same departure and email already active), `409 DEPARTURE_CLOSED`, `404 DEPARTURE_NOT_FOUND`, `400 VALIDATION_FAILED`, `429 RATE_LIMITED` (with `retryAfterSeconds`).
- **Honeypot fake 201:** byte-for-byte the 201 schema. It has a random `id` and a `reference` from the same generator, `status: "held"`, and `totalMinor` from `quoteTotalMinor` with the catalog price. There is no DB write and no `Idempotent-Replayed` header. The log records only `honeypot_hit` with the requestId. A retry gets a different fake reference, which is acceptable for bots.

**Generated clients/types:** none generated. The shared package exports the zod schemas, the factory, `stepForPath`, `quoteTotalMinor`, `canonicalJson` and the `z.infer` types.
- The web imports them directly through the `@veyra/shared` workspace dependency.
- The API consumes the TS source at dev/test time (tsx/vitest) and bundles it into `dist` via tsup `noExternal`.
- A schema change updates both sides in the same commit, and typecheck in CI catches drift.

**DB schema (Postgres 17 / Neon; Drizzle `date(..., { mode: 'string' })` for every date column):**
- `departures(id uuid pk default gen_random_uuid(), code text unique, launch_date date, return_date date check (return_date > launch_date), status text not null default 'open' check (status in ('open','closed')), created_at)`. Index on `launch_date`.
- `departure_cabins(departure_id fk, cabin text check in ('horizon','meridian','zenith'), total smallint check (total >= 0), price_minor bigint check (price_minor > 0), primary key (departure_id, cabin))`
- `reservations(id uuid pk, reference text unique, departure_id fk, cabin text, guests smallint check (guests between 1 and 2), lead_first_name, lead_last_name, lead_email text, lead_phone, lead_country char(2), lead_dob date, companion jsonb null, notes text, total_minor bigint, status text default 'held' check in ('held','confirmed','cancelled'), idempotency_key uuid unique, request_hash text not null, created_at timestamptz default now())`
  - `create unique index reservations_active_email_per_departure on reservations (departure_id, lower(lead_email)) where status <> 'cancelled';` This is the duplicate guard.
  - `index on (departure_id, cabin) where status <> 'cancelled'` for capacity counts.

**Client idempotency-key lifecycle** (`features/reserve/idempotency.ts`; the debate's "one thing"):
- **Created:** lazily, at the first Submit on step 4, never earlier.
- **Draft fields:** `{ idempotencyKey, bodyHash, lastOutcome }` in sessionStorage. `bodyHash = sha256(canonicalJson(makeReservationSchema({ launchDate }).parse(values) minus website))`, computed with `crypto.subtle`. The draft is persisted **before** the fetch, so a refresh or crash mid-request still reuses the key.
- **Reused:** when the new `bodyHash` equals the stored one (retry, double-click, refresh, duplicated tab).
- **Rotated:** only when the hash changed **and** `lastOutcome` is `none` or `rejected`. A definitive 4xx means nothing was stored under the old key: 409 sold-out, closed or duplicate, 400 validation, 404.
- **`lastOutcome = 'unknown'`:** set on a network error, timeout, 5xx or aborted request, where the server may or may not have stored it. What happens next depends on Q7.
  - **Option A (recommended):** the key is **kept even if the user edits**. The next submit with an edited body resolves server-side. If the first attempt never landed, the result is a 201 on the new body. If it landed, the result is a 422 with `existing`, and the UI shows `AlreadyHeldPanel`: "You already hold seat VO-31-7K2Q9M on Meridian, 14 Mar 2031." It offers two actions, *Keep this reservation* (goes to Success with the stored summary and clears the draft) and *Contact a specialist to change it* (a mailto with the reference). No second reservation can be created.
  - **Option B:** while `unknown`, step edits are locked (Back and edit links are disabled, with the note "Confirming your last attempt…"). Only *Retry*, with the same key and body, is offered until a definitive response arrives. Then the normal rules apply. 422 is only reachable through bugs or tampering, and the UI shows a generic "This attempt was already used. Start again." with a fresh key and preserved values.
- **Cleared:** on 201 or 200 replay, after the Success snapshot is stored.

## 5. Work Units (conventional commits, each independently committable; 48 total)

Each commit is small, builds, and passes lint/typecheck. The body trailers are `AI-Assist: claude|pair|hand` (see §11) and `Skills: <skills invoked>` for every web commit (see the Design System skill protocol).

### A. Foundation (one developer, first, ~2 h)
1. `chore: init pnpm workspace, tsconfig base, eslint/prettier, editorconfig`
2. `chore: add CLAUDE.md with repo rules, skill protocol and design-system pointers`
3. `ci: add lint/typecheck/test workflow with postgres service`
4. `chore: add docker-compose postgres for local dev`

### B. packages/shared (developer API, ~2 h)
5. `feat(shared): catalog with pricePerCabinMinor, money and quoteTotalMinor`
6. `feat(shared): reservation base schema, makeReservationSchema({ launchDate }) age rule, step sub-schemas, stepForPath, canonicalJson`
7. `feat(shared): availability schema and discriminated api error schema (sold-out, 422, 429 payloads)`
8. `test(shared): validation edge cases (companion rule, capacity, honeypot, strict keys) and age factory boundaries (18th birthday on launch day, 76th, Feb 29), canonicalJson stability`

### C. apps/api (developer API, ~7 h)
9. `feat(api): hono app factory, env (incl. TRUSTED_PROXY_HOPS), request id, secure headers, cors allow/expose headers, error middleware`
10. `feat(api): client ip resolution behind trusted proxy hops` (with `client-ip.test.ts` spoofed-XFF case)
11. `feat(api): drizzle schema (string dates, stored departure status) and initial migration`
12. `feat(api): constraints migration (checks, partial unique email index)`
13. `feat(api): idempotent seed from catalog prices` (with `seed-catalog.test.ts`)
14. `feat(api): health and no-store availability endpoints with derived sold_out`
15. `feat(api): create reservation transaction with row lock, capacity check and quote`
16. `feat(api): idempotency fast path, re-check after lock, rollback-then-reread on 23505, 422 body`
17. `feat(api): rate limiting with Retry-After and retryAfterSeconds, body size limit, honeypot fake 201`
18. `test(api): integration tests for availability, reservations, 422 and sold-out bodies, cors preflight`
19. `test(api): concurrency — 10 parallel bookings for last cabin yield exactly 1; two parallel same-key requests on last seat yield 201 + 200; same key with different cabin yields 201 + 422`
20. `build(api): tsup bundle with shared inlined, railway config at repo root, migrate-on-deploy, graceful shutdown`

### D. apps/web foundation (developer WEB-1, first, ~3 h; blocks all web sections)
21. `feat(web): vite react tailwind v4 scaffold with routes, lazyWithRetry and route error boundary`
22. `feat(web): design tokens (colour, type, space, easing, durations) and fonts with metric-matched fallbacks`
23. `feat(web): ui primitives (button, tag, field, radio card, stepper, accordion) and ArtImage`
24. `feat(web): lenis + scrolltrigger provider (after first paint), reduced-motion and gpu-tier hooks`
25. `feat(web): nav, footer, skip link, grain overlay`

### E. apps/web landing (WEB-1 and WEB-2 in parallel after D)
26. `feat(web): prerender hero copy into index.html with css keyframe reveal` (WEB-1)
27. `feat(web): hero horizon sunrise and gsap takeover of static hero nodes` (WEB-1)
28. `feat(web): manifesto with scroll-scrubbed word reveal` (WEB-1)
29. `feat(web): journey state model (pure p -> frame) with unit tests` (WEB-1)
30. `feat(web): pinned journey scroll story with telemetry hud and code placeholder silhouettes` (WEB-1)
31. `feat(web): art pipeline (build-art script, grade.json, PROMPTS.md)` (WEB-2; WEB-1 consumes)
32. `feat(web): journey raster layers (capsule, chutes, station, spaceport) on journeyState transforms` (WEB-1; needs art, see §6 checkpoint)
33. `feat(web): station cabins with graded raster stills and experiences grid` (WEB-2)
34. `feat(web): earth centrepiece scene (shaders, atmosphere, city lights, clouds)` (WEB-2)
35. `feat(web): station orbit ground track, drag/keyboard rotation, viewpoints` (WEB-2)
36. `feat(web): earth lazy gate, error boundary, context-loss fallback, offscreen pause` (WEB-2)
37. `feat(web): mission tiers, faq, final cta` (WEB-2)

### F. apps/web reserve flow (WEB-3, after D and after shared §B is merged)
38. `feat(web): reserve layout, stepper and reducer with session draft (key, bodyHash, lastOutcome)`
39. `feat(web): departure step backed by no-store /availability`
40. `feat(web): cabin step with capacity-aware guest count`
41. `feat(web): guest details step with rhf and age-aware resolver from makeReservationSchema`
42. `feat(web): review and submit with idempotency key lifecycle, success, sold-out recovery, rate-limit state`
43. `feat(web): 422 already-held state, outcome-unknown handling, VALIDATION_FAILED jump to owning step`
44. `test(web): playwright happy path, validation path and sold-out recovery`

### G. Polish, deploy, docs (everyone, last ~8 h)
45. `perf(web): bundle split audit, texture and art compression check, font subsetting, preload`
46. `fix(web): a11y pass (focus order, labels, live regions, contrast)`
47. `chore(web): og image, meta, favicon, 404, cloudflare pages headers and api base url`
48. `docs: README with architecture, decisions, live links and Lighthouse scores; AI_NOTES.md final pass` (AI_NOTES is also touched in many earlier commits)

That is 48 commits. Collapse any that turn out trivial, but stay above 30.

## 6. Execution Order

- **Sequential first:** A (foundation). Nothing else starts until the workspace, lint and CI exist (about 2 h).
- **Then in parallel:**
  - **API developer** runs B then C. B (shared) must land first because web reserve depends on it, including the factory, `stepForPath` and the error union.
  - **WEB-1** runs D (tokens, primitives, motion infra). Every landing section consumes tokens and motion constants, so D blocks E and F.
  - **Human (art, Q6 option A or B):** starts generating stills as soon as commit 31's `PROMPTS.md` lands (about hour 8–10). The prompts can be written right after the tokens (commit 22), so this does not wait on code.
- **After D merges, in parallel:** WEB-1 (hero, manifesto, journey), WEB-2 (art pipeline, station, Earth, missions, FAQ), WEB-3 (reserve flow; needs B merged, can mock `/availability` from the shared schema until C14 lands).
- **Sequential last:** G after all merge. Deploy happens early as a smoke test: commit 47's headers part and C20 go out right after D and C14, so the pipeline is proven on day 1. It deploys again at the end.
- **Git mechanics:** each developer works in a branch inside a worktree under `veyra-orbital/.worktrees/<name>` (gitignored, not in `personal/` root). Rebase onto main and fast-forward merge to keep a linear, real history. No squash. Developers do not push; the conductor pushes verified main.

**Hard checkpoints (hours from the agreed clock start):**

| Hour | Must be true | If not |
|---|---|---|
| 12 | Live URL serves the landing shell with the prerendered hero; API `/health` green on Railway; shared merged | Stop feature work until deploy is green |
| 24 | Hero first 3 s final; journey pinned with placeholder silhouettes; reserve steps 1–3 against the live API; transaction plus concurrency tests green | Apply cut-first items |
| **36** | **Journey and cabin art final**: raster assets graded, in `public/art`, wired to `journeyState(p)` and the cabin cards | Ship the code placeholders and code-gradient cabin windows **permanently**, and apply cut-second art items. Do not keep iterating on art after this |
| 48 | Reserve flow end to end on prod, including 409/422/429 states; Earth interactive (drag + viewpoints) | Apply cut-second items |
| 60 | Feature freeze. Only polish, a11y, perf, copy and docs from here | — |
| 66 | Video recorded; AI_NOTES complete | — |
| 70 | Submitted (2 h buffer) | — |

**Cut-list (ranked; cut from the top of each tier first):**

- **Never cut** (these are what the brief scores):
  - Live deploy of web and API.
  - Hero first 3 s, with the prerendered LCP.
  - Journey with all four chapters (placeholder art is acceptable).
  - The interactive Earth: drag plus viewpoint chips.
  - Mission tiers, FAQ, footer.
  - Reserve flow with validation, loading, error and success states.
  - API transaction with idempotency, plus the concurrency tests.
  - Reduced-motion paths in every section.
  - Responsive layout from 375 to 1920.
  - README, AI_NOTES and the video.
- **Cut first** (from hour 24 if behind):
  1. Earth day scrubber and the "you'll pass over this N times" maths. Captions become static.
  2. Footer live UTC clock and station lat/long.
  3. Hero pointer parallax on stars.
  4. Manifesto scroll scrub. It becomes a paragraph fade.
  5. Mobile reserve bottom-sheet summary. It becomes an inline summary block.
  6. Experiences SVG glyphs. The grid becomes typographic only.
  7. The custom OG image, replaced by a crop of a cabin still or the Earth fallback.
  8. Playwright sold-out spec. The happy path and validation path stay.
- **Cut second** (from hour 36/48 if still behind):
  1. Journey raster art. Keep the code silhouettes (an hour-36 rule).
  2. Cabin raster stills. Cards use a code-gradient window slice plus typography.
  3. Earth cloud layer and city-lights shader. Day/night blend and the atmosphere rim stay.
  4. Journey docking reticle and capsule vibration detail.
  5. Final CTA mirrored limb animation. It becomes a static limb.

Clock: Day 1 (0–24 h) = A, B, C, D, hero, first deploy, prompts out to the human. Day 2 (24–48 h) = journey, art integration by hour 36, Earth, station, reserve flow, tests. Day 3 (48–72 h) = missions/FAQ, polish, perf, a11y, final deploy, AI_NOTES, video.

## 7. Risks and Open Questions (decisions for the human)

Each question comes with a recommendation first and the minimum answer needed.

1. **API host.** *Recommend Railway.* It is NexaPay's own host, it does not sleep, and the trial covers the review window.
   - **Answer needed:** "Railway" (and you will run `npx @railway/cli login` in the browser and add a card if asked), or "Render" (no card, but a 30–60 s cold start after 15 min idle, partly hidden by the pre-warm and the keepalive cron), or "Workers" (zero cold start and wrangler already logged in, but not literally the "Node.js backend" the brief asks for).
2. **Database.** *Recommend Neon free.*
   - **Answer needed:** "yes, I'll sign up to Neon in the browser (2 min) and paste the pooled `DATABASE_URL`". Also: "Docker Desktop: will start it" or "no Docker, use a Neon dev branch for local".
3. **Currency.** *Recommend fictional Veyra Credits (VC)*, at VC 2.45M / 3.8M / 6.2M **per cabin** (one or two guests share the price).
   - **Answer needed:** "VC" or "USD". USD reads more grounded to wealthy buyers but invites "is this real" questions.
4. **Earth textures.** *Recommend NASA Blue Marble / Black Marble* (public domain, photoreal, about 700 KB WebP, lazy).
   - **Answer needed:** "NASA" or "stylised dot globe" (about 40 KB, but close to the Stripe/GitHub cliché).
5. **Repo and clock.** *Recommend* a public repo `veyra-orbital` under your logged-in GitHub account, created at the first push.
   - **Answer needed:** (a) the exact clock-start time you will tell the recruiter, since commit timestamps will show it, and (b) whether the repo name is OK.
6. **Raster art source (open tradeoff from the debate).** Claude cannot produce raster images itself. I checked: the installed `image` skill is a workflow around Gemini/Replicate/Ideogram APIs, and no API key for them is set in this environment. Every option feeds the same inventory, the same `PROMPTS.md`, the same `grade.json` and the same `build-art` script. Code placeholders ship first, so nothing blocks on art.
   - **(A) You generate the stills** in Midjourney, Flux or similar from the crew's prompts. Cost: about 1–2 h of your time between hours 10 and 30. Best look and full art direction. *Recommended.*
   - **(B) The crew generates them via the `image` skill.** Cost: you provide a Gemini or Replicate API key (a few dollars of usage). There is less hand-picking, so expect re-rolls, and the prompts have to be tightened.
   - **(C) NASA public-domain photography plus a heavy grade.** Cost: zero generation risk, but less cinematic. There are no PD photos of luxury cabin interiors, so the cabins would fall back to code-gradient windows (cut-second item 2). Real NASA or SpaceX hardware is recognisable and weakens the fictional brand.
   - **Answer needed:** "A", "B plus key" or "C". A mix also works, for example A for cabins and C for the station.
7. **Outcome unknown after a lost response (the judge's blind spot).** After a network loss, the user may edit and resubmit, and could end up holding seats on two departures.
   - **(A) Keep the key across edits while the outcome is unknown.** The server answers 201 if the first attempt never landed, or 422 with the existing reservation's non-PII summary, and the UI offers "Keep this reservation". Cost: about 1 h more UI, and a small info disclosure (reference, departure, cabin) limited to the holder of a random UUID key and rate-limited. *Recommended:* no dead-end for the user, and it reads well to a payments reviewer.
   - **(B) Lock edits until a same-key retry gets a definitive answer.** Cost: a clumsier UX ("Confirming your last attempt…"; if the network stays down the user is stuck on Retry). Simpler: the 422 body has no `existing` and the UI shows only a generic restart.
   - What differs between A and B is limited to: the 422 body (`existing` present or not), `idempotency.ts`'s rotation rule while `lastOutcome = 'unknown'`, whether the step-4 edit links are disabled, and `AlreadyHeldPanel` versus a generic restart panel. The transaction, schema and tests are identical.
   - **Answer needed:** "A" or "B".

Other risks (no decision needed):
- **WebGL on low-end Android.** Mitigated by the gpu-tier check, the static fallback, DPR cap 1.5, frameloop `demand` offscreen, and the context-loss fallback.
- **GSAP pin plus Lenis jank on iOS Safari.** Mitigated: Lenis `syncTouch: false` (native touch scroll), ScrollTrigger `normalizeScroll` off, and a real-iOS test by day 2.
- **Post-deploy chunk 404.** Cloudflare Pages serves `index.html` for a missing hashed chunk. `lazyWithRetry` reloads once (guarded by a sessionStorage flag). After that, the route error boundary shows a calm panel.
- **The in-memory rate limit is per instance.** Acceptable for a single instance; README names Redis as the scale path. If the hop count is misconfigured, every user shares one bucket. The health-log check on first deploy catches that.
- **PII** (name, DOB, email) is stored. Bodies are not logged, only request IDs. The 422 option A summary carries no PII. README notes the retention policy. No migration risk (greenfield).
- **Raster art weight.** Mitigated by budgets in §10, lazy loading, and the hour-36 rule.

## 8. Decisions

1. **Hono on Node plus Drizzle with hand-reviewed SQL and a raw-SQL booking transaction, bundled by tsup with `@veyra/shared` inlined.** Testable via `app.request()`, and the critical SQL stays visible. *Rejected Express 5 (NexaPay's stack):* more glue and weaker typing. *Rejected building shared as a separate package:* an extra build step and a Railway context that can miss it.
2. **Tier = cabin class, priced per cabin.** The catalog is authored, the seed copies it, and the locked DB row is the runtime price via `quoteTotalMinor`. *Rejected per-guest pricing:* it doubles Meridian/Zenith totals (the v1 example bug), and a pricing matrix adds form complexity with no user value.
3. **Capacity via a `FOR UPDATE` lock on `departure_cabins`, with the idempotency lookup repeated after the lock.** The partial unique index is the last guard. *Rejected `pg_advisory_xact_lock(key)` first:* a second lock type to explain live, for the same guarantee. *Rejected SERIALIZABLE with retry:* needs retry loops.
4. **Keep `request_hash` and 422** (the judge upheld the defender on P-approach-3). 422 is reachable when a user edits after a lost response (plan v1 lines 334/539/550/552). Without the hash, the server would either replay an old reservation for a new body or silently create a second one. *Rejected dropping it:* less code, but a correctness hole that a payments reviewer would spot.
5. **Centrepiece = rotatable photoreal Earth with the station's ground track and viewpoints.** One lazy heavy chunk; the hero stays WebGL-free. *Rejected the cabin configurator:* it needs modelled 3D interiors, with a high risk of looking cheap.
6. **The journey is DOM-driven by a pure `journeyState(p)`: graded raster cut-outs for objects, code gradients for light.** GSAP/Lenis drive the landing, and Motion is used only in `/reserve`. *Rejected hand-drawn SVG objects (P-approach-1):* cheap-looking at this quality bar. *Rejected a 3D journey:* double the GPU cost, and reduced motion would need a separate implementation.
7. **Hero copy is prerendered as static HTML outside the React root at build time, and GSAP adopts the nodes.** React never re-renders the LCP element. *Rejected full SSG/Next.js:* hydration and SSR-safety work across GSAP, Lenis and R3F costs about half a day of the 72 h.

## 9. Behaviour and flow

**What changes for the visitor:**
- The headline, subline and CTAs are in the first HTML response and reveal within 300 ms. There is no WebGL until the Earth section approaches.
- "Reserve a seat" CTAs (nav, hero, tiers with `?cabin=`) open `/reserve`. The draft survives a refresh (sessionStorage), including the pending idempotency key.
- Sold-out cabins are visible but disabled, and counts are never served from the HTTP cache.
- A double submit, a retry or a refresh mid-request never creates two reservations, and a retry after a lost response returns the original instead of "sold out".
- Under the age rule, a guest who turns 18 the day after launch is stopped on step 3, not after submit.
- Success shows a reference code. If an earlier attempt already succeeded, the visitor sees it (Q7 option A) instead of getting a second seat.

**What this plan deliberately does not do:**
- No payments or checkout.
- No email sending.
- No admin UI (README shows a `psql` query instead).
- No auth or accounts.
- No CMS or i18n.
- No server rendering beyond the static hero copy. It is a SPA with static meta and OG tags.
- No cross-departure "one active reservation per email" rule. Q7 handles the lost-response case; a deliberate second booking on another departure is allowed.

```mermaid
sequenceDiagram
  participant U as Visitor
  participant W as ReservePage (reserveReducer, draftStorage, idempotency.ts)
  participant A as apps/api Hono (app.ts, routes/reservations.ts)
  participant S as services/reservations.ts
  participant DB as Postgres (Neon)
  W->>A: GET /api/availability (no-store, CORS allowlist, rate limit by client-ip)
  U->>W: steps 1-3, resolver = makeReservationSchema(launchDate)
  U->>W: Submit on step 4
  W->>W: h = sha256(canonicalJson(parsed)), reuse key if h == draft.bodyHash or outcome unknown (Q7-A), else new uuid, persist {idempotencyKey, bodyHash} BEFORE fetch
  W->>A: POST /api/reservations + Idempotency-Key
  A->>A: no auth (public). CORS, rate limit, strict parse, load departure, age factory, honeypot, requestHash
  A->>S: createReservation(input, key, requestHash)
  S->>DB: fast path SELECT by idempotency_key (found = 200 replay or 422)
  S->>DB: BEGIN, SELECT departure_cabins FOR UPDATE
  S->>DB: re-check idempotency_key, status, count active (sold out = ROLLBACK + fresh cabinsRemaining)
  S->>DB: INSERT, COMMIT (23505 = ROLLBACK then re-read, giving 200, 422 or 409 DUPLICATE)
  A-->>W: 201, 200 Idempotent-Replayed, 409 with counts, 422, 429 retryAfterSeconds
  W-->>U: 201/200 Success, clear draft. Network loss = outcome unknown, Retry with same key
  W-->>U: 409 sold out = step 2 with fresh counts. 422 = AlreadyHeldPanel (A) or restart (B)
```

---

## Design System (the 45 points: visual design 25 + motion 20)

### Skill protocol (mandatory)

All of the skills below are installed in `~/.claude/skills`, except `frontend-design`, which is a plugin (`frontend-design@claude-plugins-official`). `ui-ux-pro-max` is **not installed**, so don't reference it.

Rules:
- Before building a section, the developer agent **invokes** the listed skills (not just reads them) and records them in the commit trailer `Skills: ...`.
- visual-qa reviews every section with its listed skills at 375, 768, 1440 and 1920, with both motion settings.
- A section is not "done" until the visual-qa skill pass has no blocking findings.

| Section / commits | Developer invokes before building | visual-qa reviews with |
|---|---|---|
| Tokens, type, grid, primitives (21–25) | `frontend-design` (plugin), `apple-design`, `impeccable`, `emil-design-eng` (+ `ui-cheatsheet.md`) | `impeccable` |
| Hero (26–27) | `choreograph`, `animate`, `apple-design`, `animation-performance` (LCP, compositor-only) | `review-animations`, `impeccable` |
| Manifesto (28) | `find-animation-opportunities`, `animate` | `review-animations` |
| Journey state, pin and raster layers (29, 30, 32) | `choreograph`, `animate`, `animation-performance` | `review-animations`, `improve-animations`, `animation-performance` |
| Art pipeline, prompts, grade (31) | `frontend-design` (plugin), `apple-design`; `image` only under Q6 option B | `impeccable` (art consistency against the grade) |
| Cabins and experiences (33) | `apple-design`, `emil-design-eng`, `find-animation-opportunities` | `impeccable`, `review-animations` |
| Earth centrepiece (34–36) | `animation-performance`, `gestures` (drag damping), `animate`, `emil-design-eng` (`performance-cheatsheet.md`) | `animation-performance`, `review-animations` |
| Missions, FAQ, final CTA, footer (37) | `impeccable`, `emil-design-eng`, `animate` | `impeccable`, `improve-animations` |
| /reserve flow and states (38–43) | `emil-design-eng` (+ `ui-cheatsheet.md`), `animate`, `impeccable` | `impeccable`, `review-animations` |
| Polish (45–46) | `animation-performance`, `improve-animations`, `find-animation-opportunities` | full `review-animations` and full `impeccable` pass on the deployed URL |

### Concept: "Quiet altitude"
The site is an observation deck, not a rocket ad. Lots of black, one warm line of light (the terminator: sunrise along Earth's limb), editorial serif, and instrument-style mono telemetry. Nothing bounces, because there is no gravity: everything drifts and settles.

### Colour tokens (`styles/tokens.css`, Tailwind v4 `@theme`)
| Token | Value | Use |
|---|---|---|
| `--color-void` | `#050608` | page background |
| `--color-deep` | `#0A0C10` | section bands, form panel |
| `--color-hull` | `#12151B` | cards, inputs |
| `--color-hull-2` | `#1A1E26` | hover/raised |
| `--color-line` | `rgb(236 230 218 / 0.10)` | hairlines, borders |
| `--color-line-strong` | `rgb(236 230 218 / 0.22)` | focused borders |
| `--color-bone` | `#ECE6DA` | primary text (warm off-white, never pure white) |
| `--color-mist` | `#A49E92` | secondary text (≥ 7:1 on void) |
| `--color-dust` | `#6F6A62` | tertiary, captions (≥ 4.5:1 on void, large/mono only) |
| `--color-terminator` | `#E8A65E` | the one accent: CTAs, sunrise line, active states |
| `--color-terminator-deep` | `#B8743A` | pressed, gradients into amber |
| `--color-atmos` | `#8FB3DE` | Earth glow and orbit track only, never UI chrome |
| `--color-danger` | `#E07A62` | errors (warm, not pure red) |
| `--color-ok` | `#9CC2A0` | success tick |

Rules:
- The accent covers at most about 5% of any viewport.
- Use no gradients except light phenomena (horizon, atmosphere, exhaust, re-entry glow). No purple and no neon.
- A 3% SVG noise grain overlay is fixed on the body to kill banding on dark gradients. It also unifies raster art with the code layers, so the grain is never baked into the stills.

### Typography (self-hosted via fontsource, `font-display: swap` with metric-matched fallback faces (`size-adjust`, `ascent-override`) to keep CLS ≈ 0, Latin subset only, preload the two display weights)
- **Display: Newsreader Variable** (`@fontsource-variable/newsreader`, opsz 6–72, wght 200–800), set at opsz 72, weight 300 and tracking -0.02em. It is editorial and calm and has a beautiful light italic for single emphasised words ("Seven days *above* everything"). It reads as a travel magazine, not tech.
- **Text/UI: Geist Variable**, a neutral grotesk with excellent small sizes and a Linear/Vercel-level finish.
- **Telemetry/labels: Geist Mono Variable**, uppercase, tracking +0.08em, 11–13 px. Used for altitude, velocity, T+ clock, codes, prices and step numbers. This is the "instrument" voice.

Why: a serif plus mono pairing avoids the space-industry cliché (wide extended caps grotesk) and signals luxury hospitality, with precision as the second voice.

Fluid type scale (min at 375, max at 1920):
| Token | Size | Line-height | Use |
|---|---|---|---|
| `display-xl` | `clamp(3.25rem, 1.6rem + 7vw, 10rem)` | 0.92 | hero headline |
| `display-l` | `clamp(2.5rem, 1.5rem + 4.4vw, 6.5rem)` | 0.98 | chapter titles |
| `display-m` | `clamp(2rem, 1.4rem + 2.6vw, 4rem)` | 1.05 | section titles |
| `title` | `clamp(1.375rem, 1.2rem + 0.7vw, 1.875rem)` | 1.2 | card titles (serif) |
| `body-l` | `clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)` | 1.55 | lead paragraphs |
| `body` | `1rem` | 1.6 | body |
| `small` | `0.875rem` | 1.5 | meta |
| `mono-s` | `0.75rem` | 1.4 | telemetry, tags |

Measure: body ≤ 62ch and lead ≤ 48ch. Use `text-wrap: balance` on headings and `pretty` on paragraphs.

### Space, grid, rhythm
- 4 px base. Scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192.
- Section padding: `clamp(96px, 12vw, 192px)` vertical.
- Grid: 12 columns, max content width 1440, gutter `clamp(16px, 2vw, 32px)`, side margin `clamp(20px, 5vw, 96px)`. Mobile uses 4 columns.
- Asymmetry is the default. Text sits in columns 1–5 or 2–6, with art bleeding to the right edge. Avoid centred everything except the hero and final CTA.
- Hairline dividers (`--color-line`) with mono labels such as `02 / THE STATION` start each section.
- Radii: 2 px inputs, 999 px pills for CTAs only. Cards are square with hairline borders (instrument panels, not bubbly).

### Art source and raster asset inventory

**Split (P-approach-1, narrowed):**
- Figurative objects and cabin interiors are **art-directed raster**.
- Light phenomena stay **code**: sky gradient, Earth limb, atmosphere rim, sunrise line, exhaust bloom, re-entry plasma, docking pulse, stars.
- Raster layers are plain `<img>`/`<picture>` elements positioned only by `transform` and `opacity` from the same `journeyState(p)` frame. Reduced-motion frames therefore show the same art frozen.
- The source of the stills is human decision Q6. The pipeline below is identical for every option.

**Inventory** (all exported by `scripts/build-art.mjs` from `art-src/masters/`; sizes are the hard budget per file):

| File (under `apps/web/public/art/`) | Used in | Pixels | Format | Max size |
|---|---|---|---|---|
| `journey/capsule.webp` / `capsule-m.webp` | Journey ch. 01, 03, 04 (rotated for re-entry) | 1200×1200 / 600×600 | WebP with alpha, q80 | 90 KB / 35 KB |
| `journey/capsule-chutes.webp` / `capsule-chutes-m.webp` | Journey ch. 04 (crossfade on `chuteOpen`) | 1000×1600 / 500×800 | WebP with alpha, q80 | 90 KB / 35 KB |
| `journey/station.webp` / `station-m.webp` | Journey ch. 03 (`stationX`, `dockProgress`) | 2400×1000 / 1200×500 | WebP with alpha, q80 | 160 KB / 60 KB |
| `journey/spaceport.webp` / `spaceport-m.webp` | Journey ch. 01 foreground silhouette strip (dusk coast + launch tower) | 2400×600 / 1200×300 | WebP with alpha, q75 | 70 KB / 30 KB |
| `cabins/horizon-1600.{avif,webp}` / `horizon-800.{avif,webp}` | Cabin card Horizon | 1600×2000 / 800×1000 (4:5) | AVIF q55 + WebP q78 fallback | AVIF 140 KB / 60 KB |
| `cabins/meridian-1600.{avif,webp}` / `meridian-800.{avif,webp}` | Cabin card Meridian | same | same | same |
| `cabins/zenith-1600.{avif,webp}` / `zenith-800.{avif,webp}` | Cabin card Zenith | same | same | same |

Totals: journey ≤ 410 KB desktop / ≤ 160 KB mobile. Cabins ≤ 420 KB desktop / ≤ 180 KB mobile (AVIF). All of it is lazy and below the fold. `public/og.jpg` (1200×630, ≤ 120 KB) is composited from the Meridian still plus the wordmark.

**Shared prompt template** (`art-src/PROMPTS.md`; `{SUBJECT}`, `{FRAMING}`, `{AR}` vary per asset, the rest never changes):

> {SUBJECT}. {FRAMING}. Cinematic still, quiet-luxury hospitality photography crossed with archival spaceflight documentation, year 2031. One warm low key light from the left like sunrise (amber, about 3200 K), a soft cool fill from below like earthlight (pale blue), deep near-black surroundings. Matte materials only: bone-white ceramic, brushed titanium, undyed wool, smoked walnut. Restrained, calm, generous negative space. Shot on a large-format camera, 50 mm, f/4, low contrast, lifted shadows. No text, no logos, no flags, no insignia, no visible faces, no lens flare, no neon, no purple, no sci-fi greebles, no clutter. Aspect ratio {AR}.

- **Cut-outs** (capsule, chutes, station, spaceport) add: "isolated object on a pure black background, entire object in frame, rim-lit edge, no ground, no stars". Alpha is cut in the pipeline.
- **Subjects:**
  - capsule: "a sleek seven-seat crew capsule, smooth ceramic heat shield, small round windows, no markings", 3/4 view, 1:1.
  - capsule-chutes: "the same capsule descending under three pale parachutes", low angle, 5:8.
  - station: "a slender private space station, long truss with two gold-white solar wings, one large spherical observation cupola", side view, 12:5.
  - spaceport: "silhouette of a low desert coastline at dusk with a single slender launch tower", wide, 4:1.
  - horizon: "a compact orbital guest cabin, one bed, a 60 cm round porthole filled with the blue curve of Earth", eye level, 4:5.
  - meridian: "a two-guest orbital suite, wall-height window onto Earth at sunrise, wool throw", eye level, 4:5.
  - zenith: "a large orbital suite under a 180-degree glass dome, Earth filling the dome", low wide, 4:5.

**One grade** (`art-src/grade.json`, applied identically by `build-art.mjs` via sharp to every asset; never hand-graded per image):
1. Black point lifted to `#0A0C10`.
2. Shadows tinted toward `--color-hull` `#12151B`, highlights toward `--color-bone` `#ECE6DA`.
3. Global saturation −15%.
4. 8% warm split-tone (`--color-terminator`) in the highlights only.
5. Gentle S-curve capped at +6 contrast.
6. No sharpening halo. Grain is not baked (the global grain overlay supplies it).
7. Cut-outs: alpha from a luminance key plus a 1 px edge choke, then premultiplied.

The script fails if any output exceeds its budget.

### Motion language
| Token | Value | Use |
|---|---|---|
| `--ease-drift` | `cubic-bezier(0.16, 1, 0.3, 1)` | reveals, entrances (expo-out) |
| `--ease-orbit` | `cubic-bezier(0.65, 0, 0.35, 1)` | moves between states, camera tweens |
| `--ease-ui` | `cubic-bezier(0.25, 1, 0.5, 1)` | hovers, presses, inputs |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | exits (always faster than entries) |
| `--dur-micro` | 120 ms | press, toggle |
| `--dur-ui` | 220 ms | hover, focus, field states |
| `--dur-reveal` | 700 ms | text/element reveals |
| `--dur-scene` | 1200 ms | step transitions, camera moves |
| `--dur-hero` | 2400 ms | hero total |

Principles:
- Opacity plus translate of 8–24 px, or clip/mask. No scale over 1.04.
- No springs with overshoot. Motion springs use `bounce: 0`.
- Text stagger is 60–80 ms per line, not per letter.
- Scrubbed animations are linear to scroll; easing comes from Lenis inertia.
- Animate only transform, opacity, clip-path and shader uniforms. Raster layers get `will-change: transform` only while the journey is pinned.
- **Reduced motion:** Lenis off, no pins, no scrubs, reveals become 200 ms opacity fades, and the Earth renders the static image. A visible "Rotate" button still lets you step viewpoints by click with instant cuts.

### Storyboard

**Global.**
- **Nav:** the wordmark `VEYRA ORBITAL` in Geist Mono, tracking +0.3em. Links: Journey, Station, Missions, FAQ. The pill CTA is `Reserve a seat`.
- **Nav behaviour:** transparent over the hero. After 80 vh it becomes `--color-void/70` with backdrop-blur and a hairline. It hides on scroll-down and reveals on scroll-up.
- **Mobile nav:** wordmark plus CTA plus a menu button opening a full-screen sheet with links in display serif.

**0. Hero (100 svh).**
- **Visual:** a starfield (canvas 2D, about 400 stars, slow parallax with pointer on desktop only). The Earth's limb is a huge arc from the bottom (CSS radial gradients plus SVG stroke for the atmosphere line), with a thin warm terminator line catching the sunrise. All of it is code, with no raster above the fold.
- **Markup ownership:** the h1, subline, CTA pair and mono tag are static HTML in `index.html` (`#hero-static`, generated at build from `content/copy.ts` by `build/prerender-hero.tsx`). React renders only the art layers behind them. `lib/hero-static.ts` routes CTA clicks through the router and hands the nodes to GSAP.
- **First 3 s (choreograph):**
  - 0–300 ms: pure black, the stars fade in at 0.4 opacity (CSS keyframes, no JS).
  - 150–1100 ms: the headline lines reveal through masks via **CSS keyframes** in `global.css` ("Seven days" from 150 ms / "*above* everything." from 230 ms), so the LCP text paints without waiting for JS.
  - 200–1400 ms: the limb rises 12 vh into place (`--ease-drift`), and the atmosphere's blue rim brightens. This is GSAP after mount; if JS is late, the CSS final state shows.
  - 900–1900 ms: the sunrise. A warm light spreads from the left along the limb (SVG stroke-dashoffset plus a radial bloom), and a faint lens glow appears.
  - 1200–2000 ms: the subline, CTA pair and mono tag fade up (CSS keyframes, delayed). Subline: "A private station, 408 km up. Sixteen sunrises a day." CTAs: `Reserve a seat` and `See the journey ↓`. Tag: `FIRST FLIGHTS · MARCH 2031`.
  - After mount, GSAP takes over the static nodes for the scroll-out (headline drifts up and fades as the journey approaches). After that, the limb glow breathes on an 8 s loop and the stars drift.
- **LCP:** the prerendered h1. It is in the first HTML response and starts its reveal at 150 ms, so LCP ≈ FCP + ≤ 300 ms, gated only by the preloaded Newsreader 300 woff2. (v1 claimed "LCP not delayed by JS", which was false: in a plain SPA the h1 does not exist until the bundle downloads, parses and renders.)
- **Mobile:** the arc is taller and narrower, the headline is 2–3 lines, CTAs stack, and there is no pointer parallax.
- **Reduced motion:** the final frame shows instantly with a 300 ms fade (the keyframes are swapped by a `prefers-reduced-motion` media query in CSS, so this also needs no JS).

**1. Manifesto (about 120 vh).**
- A large serif paragraph (display-m), whose words go from 0.15 to 1 opacity scrubbed with scroll: "Four hundred kilometres up, the noise stops. The planet turns beneath you, slowly, every ninety-two minutes. We built a place to watch it. Twelve guests. Seven days. Nothing to do but look."
- Under it, one mono telemetry line: `ALT 408 KM · VEL 7.66 KM/S · ORBIT 92 MIN · GUESTS 12`.
- **Reduced motion and mobile:** full-opacity text, no scrub on mobile under 768 px (fade by paragraph instead).

**2. The Journey (pinned, 400 vh desktop / 280 vh mobile).**
- One sticky stage. A fixed HUD (Telemetry) sits left-bottom: `T+ 00:00:00`, `ALT`, `VEL`, and `CHAPTER 01/04`. A progress rail on the right has four ticks.
- The `journeyState(p)` pure function returns `{ skyHue, horizonCurvature, capsuleY, capsuleRotation, glow, stationX, dockProgress, reentryHeat, chuteOpen, alt, vel, chapter }`.
- `JourneyArt` stacks the code sky/limb/plasma layers and the raster layers (`capsule`, `capsule-chutes`, `station`, `spaceport`), all positioned by that frame.
- The raster files are preloaded when the section is within 1.5 viewports (`fetchpriority="low"`, explicit width/height, `-m` variants under 768 px).
- Until the raster lands, or permanently if it misses the hour-36 checkpoint, `JourneyPlaceholders` renders code silhouettes on the same transforms.
- Chapters:

| p | Chapter | Visual | Copy (display-l + body) |
|---|---|---|---|
| 0–0.25 | 01 Launch | Flat dusk horizon (code gradient), sky from deep blue to black, the `spaceport` silhouette strip in the foreground. The `capsule` cut-out rises with a warm exhaust bloom (code) and a light vibration wiggle (desktop, motion-safe only). ALT 0→100 km, Kármán line marker crossing at p≈0.22. | "Launch." / "Eight and a half minutes. Then silence." |
| 0.25–0.5 | 02 Orbit | The horizon curves into the limb, and the sky is fully black. A sunrise sweeps across the limb (accent). VEL climbs to 7.66 km/s. Stars appear. | "Orbit." / "Sixteen sunrises a day. You will stop counting by Tuesday." |
| 0.5–0.75 | 03 Station | The `station` cut-out drifts in from the right, and a docking reticle (mono, hairline) aligns. The capsule approaches and docks with a soft light pulse (code). | "The Station." / "Twelve guests. Nine crew. One very large window." |
| 0.75–1.0 | 04 Return | The capsule turns and re-entry heat (an amber plasma gradient in code, masked to the capsule's leading edge) blooms then fades. The horizon flattens to ocean blue-black, `capsule-chutes` crossfades in on `chuteOpen`, and ALT goes to 0. | "Return." / "Splashdown off Baja. Everything looks different after." |

- Copy blocks crossfade (opacity plus 16 px y) at chapter edges with 0.04 p overlap. The HUD numbers interpolate with tabular-nums.
- **Mobile:** the stage is full-bleed. Copy is pinned bottom over a gradient scrim, the HUD is reduced to ALT and chapter, and there is no vibration.
- **Reduced motion:** no pin. Four stacked panels, each rendering `JourneyArt` at fixed p = 0.15, 0.4, 0.65 and 0.9, with the copy beside it. The same code path and the same art are used, only frozen.

**3. The Station: Cabins (3 cards, asymmetric).**
Each card leads with its graded raster still (`ArtImage`, 4:5, AVIF with WebP fallback, lazy). The still shows the room and its window onto Earth, carried by the shared grade. Below it sit the name, size and window (mono), two lines of copy, and the from-price. The fallback (cut-second) is a code-gradient window slice in a hairline room outline.
- **Horizon Cabin:** 9 m², a 60 cm porthole facing Earth. "Fall asleep over the Pacific."
- **Meridian Suite:** 16 m², a wall-height window and a private hour in the cupola each day. "Room for two, and for the view."
- **Zenith Suite:** 24 m², a 180° window dome, a dedicated host and the tethered EVA option. "The whole planet, framed."

Interaction: on hover, the still drifts 8 px up and scales to 1.03 over 1200 ms (`--ease-drift`), and the border goes to `line-strong`. On touch there is no hover; tap goes to the tier.
**Mobile:** horizontal scroll-snap carousel with peeking cards (800 px variants). **Reduced motion:** no drift.

**4. Experiences (6 tiles in a 3×2 grid, typographic with small SVG glyphs).**
- Dinner in the Cupola: a tasting menu at 28,000 km/h.
- Earth Hours: a guided photography session with a crew astronaut.
- Weightless Practice: morning movement with no floor.
- The Night Pass: stargazing with the cabin lights off over the dark side.
- Letters Home: a handwritten letter posted from orbit, delivered on your return.
- Tethered Spacewalk: Zenith only, 40 minutes outside, after training.

Reveal: a stagger of 60 ms on enter. **Mobile:** one column.

**5. Centrepiece: "Your week, from above" (100 vh, Earth section).**
- **Scene:** a photoreal Earth sphere (day/night textures blended by a sun-direction dot product, with a warm terminator band tint in the accent), city lights on the night side, a cloud layer with slow drift, and an atmosphere shell with a fresnel rim in `--color-atmos`. The station is a tiny bright point with a short trail on a 51.6° inclined orbit, and the ground track is a hairline accent curve.
- **Interaction:**
  - Drag to rotate, with damping and a clamped polar angle.
  - Scroll inside the section does not zoom, to avoid scroll-jacking.
  - A **day scrubber** (mono, `DAY 1 … DAY 7`) advances the station along its track.
  - Four **viewpoint chips** (real buttons): "Aurora over Norway", "Sunrise over the Pacific", "The Himalaya at noon", "The Nile at night". Clicking one tweens the camera (`--ease-orbit`, 1200 ms) to that location and shows a caption card ("You'll pass over this 11 times this week.", computed from `orbit.ts`).
  - Keyboard: chips are tabbable, and arrow keys rotate when the canvas is focused (`role="application"`, `aria-label`, with instructions in `aria-describedby`).
- **Performance:**
  - The chunk is loaded via `lazyWithRetry` when the section is within 1.5 viewports and the browser is idle.
  - `dpr={[1, 1.5]}` and `frameloop="demand"` when idle. Rendering is paused offscreen (IntersectionObserver) and when the tab is hidden.
  - Sphere segments: 64 on desktop, 48 on mobile.
  - Textures are 2048×1024 WebP (1024 on mobile).
- **Resilience:**
  - `EarthErrorBoundary` swaps to `EarthFallback` on a chunk or shader error.
  - On `webglcontextlost`, the scene calls `preventDefault` and shows the fallback. On `webglcontextrestored` it remounts once, and a second loss stays on the fallback.
- **Fallback:** a static AVIF of the same scene plus working viewpoint chips that swap captions. Used for reduced motion, no WebGL, `gpuTier < 1`, Save-Data, and the error/context-loss paths above.

**6. Mission tiers (3 columns, Meridian visually featured with an accent hairline top border and "Most chosen" mono tag).**
All are 7 nights in orbit. Prices are per cabin, from `catalog.ts`, and one or two guests share the cabin price.

| | Horizon | Meridian | Zenith |
|---|---|---|---|
| Price per cabin | VC 2,450,000 | VC 3,800,000 | VC 6,200,000 |
| Duration | 7 nights in orbit · 3 weeks preparation | 7 nights · 3 weeks preparation | 7 nights · 4 weeks preparation incl. EVA training |
| Cabin | Horizon Cabin (1 guest) | Meridian Suite (1–2 guests) | Zenith Suite (1–2 guests) |
| Includes | Launch and return, all meals, daily cupola session, Earth Hours photography, Letters Home | Everything in Horizon, plus a private cupola hour daily, Dinner in the Cupola, a companion seat | Everything in Meridian, plus a dedicated host, a Tethered Spacewalk, a private return briefing and a launch-day suite at the spaceport |

CTA: `Reserve Horizon`, and so on, linking to `/reserve?cabin=`.
**Mobile:** stacked, Meridian first. **Reduced motion:** static.

**7. FAQ (Radix Accordion, 8 items, serif questions, body answers, height animated with `--ease-ui` 220 ms).**
1. Do I need to be an astronaut? No. You need to be in good health. Our flight surgeons screen every guest, and three weeks of preparation cover the rest.
2. How old do I have to be? Between 18 and 75 on launch day.
3. Where do flights launch from? Our spaceport in Baja California. You return by splashdown off the same coast.
4. What does preparation involve? Three weeks at our training campus: centrifuge, water survival, station systems and a lot of rest.
5. Will I feel sick? Many guests do for the first day. It passes, and the crew has seen it all before.
6. Can I bring someone? Meridian and Zenith suites take two guests. Each guest is screened separately.
7. What happens if a launch is delayed? Weather and safety come first. Delays move your mission to the next window at no cost.
8. Is my reservation binding? No. Reserving holds your seat. A specialist contacts you about screening and payment, and nothing is charged online.

**8. Final CTA plus Footer.**
- **Final CTA:** a full-height section, with the limb returning from the top (mirroring the hero, closing the loop). Headline: "The planet is waiting to be seen." CTA: `Reserve a seat`, with the mono tag `NEXT WINDOW · VO-31-03 · 14 MAR 2031` (from availability).
- **Footer:** wordmark, columns (Journey, Station, Missions, FAQ / Press, Careers, Contact / Legal, Privacy), and a mono line: `VEYRA ORBITAL IS A FICTIONAL COMPANY · A DESIGN STUDY`. There is also a UTC clock and the station's "current position" lat/long (computed, live, `aria-hidden`; cut-first item 2). Keep it quiet. Per user preference, no meta captions explaining how the app works; those go in the README.

**/reserve (separate route).**
- **Layout:** on desktop, a split view. The left 5 columns hold a sticky summary: departure, cabin, guests, total in mono (from `quoteTotalMinor`) and a small Earth fallback image. The right 7 columns hold the step panel. On mobile, a single column with the summary collapsed in a bottom sheet bar showing the total.
- **Stepper:** `01 Departure · 02 Cabin · 03 Guests · 04 Review` in mono. Completed steps are clickable (disabled while the outcome is unknown under Q7 option B), and the current step is announced via `aria-live`.
- **Step transitions (Motion):** outgoing x −16 px and fade at 180 ms with `--ease-exit`; incoming x +16 px and fade at 320 ms with `--ease-drift`. Direction-aware on Back. Reduced motion: fade only.
- **Step 1, Departure:** a list of departure cards (code, dates, cabins-left meter as hairline pips). Sold-out windows (derived `sold_out`) are disabled with the label "Waitlist soon". It has its own loading skeleton and error state with a retry.
- **Step 2, Cabin:** three radio cards (Radix RadioGroup) with the per-cabin price, `cabinsRemaining` and capacity. A guests 1/2 segmented control is enabled only if `capacityGuests` allows.
- **Step 3, Guests:**
  - RHF + zodResolver on the step-3 sub-schema from `makeReservationSchema({ launchDate })` of the selected departure, so the 18–75 rule fires here, validating on blur and then on change. Changing the departure in step 1 rebuilds the resolver and revalidates.
  - Inline errors appear below fields with an icon, linked via `aria-describedby`.
  - On a failed submit, focus moves to the first invalid field.
  - The companion fields reveal when guests = 2.
  - Consents are two checkboxes.
  - The honeypot is visually hidden.
- **Step 4, Review:** a summary table and an edit link per block.
  - **Submit button states:** idle, then loading (spinner plus "Reserving…", disabled, `aria-busy`), then success or error. The key lifecycle follows §4.
  - **Errors:**
    - `CABIN_SOLD_OUT` shows "That cabin just sold out". It writes the fresh `cabins` counts from the body into the cache, refetches with `no-store`, and offers a button back to step 2. The next submit rotates the key, because the body changed after a definitive outcome.
    - `DUPLICATE_RESERVATION` shows "You already hold a seat on this departure".
    - `VALIDATION_FAILED` jumps to `stepForPath(details[0].path)`, sets the RHF errors and focuses the first one.
    - `RATE_LIMITED` shows a calm countdown from `retryAfterSeconds`, with the button disabled until zero.
    - A network error, timeout or 5xx sets `lastOutcome = 'unknown'` and offers "Retry", which reuses the same key.
    - `IDEMPOTENCY_KEY_REUSED` (422): option A shows `AlreadyHeldPanel` with the existing reference and "Keep this reservation" / "Contact a specialist to change it". Option B shows a generic "This attempt was already used. Start again." with values kept and a fresh key.
- **Success:** a calm full panel. A thin accent ring draws on (stroke 900 ms). Headline "Your seat is held." The reference appears large in mono, with a copy button and "A specialist will contact you within two working days." The draft, key and hash are cleared.

Copy tone everywhere: calm, confident, short sentences, no exclamation marks, no "unforgettable/ultimate/journey of a lifetime".

## 10. Performance budget and a11y checklist

Budgets (CI prints sizes; the polish commit fails if exceeded):

| Item | Budget (gzip) |
|---|---|
| `index.html` incl. prerendered hero copy and critical hero CSS keyframes | ≤ 8 KB |
| Landing initial JS (React, router, GSAP+ST, Lenis, app) | ≤ 130 KB, `type=module` (deferred), Lenis/ScrollTrigger init after first paint |
| Landing CSS | ≤ 20 KB |
| Fonts preloaded (Newsreader 300 Latin + Geist Latin) | ≤ 90 KB woff2 total |
| Earth chunk (three, R3F, scene) | ≤ 260 KB, lazy |
| Earth textures | ≤ 750 KB desktop / ≤ 350 KB mobile, lazy, after LCP |
| Journey raster art | ≤ 410 KB desktop / ≤ 160 KB mobile, lazy at 1.5 viewports |
| Cabin stills | ≤ 420 KB desktop / ≤ 180 KB mobile (AVIF), lazy |
| `/reserve` chunk (Motion LazyMotion, RHF, TanStack Query, zod, steps) | ≤ 70 KB extra |
| Images above the fold | 0 (hero is static HTML + CSS/SVG/canvas) |

**LCP path:** the HTML response carries the h1 in `#hero-static`, with Newsreader 300 preloaded. The CSS keyframe reveal starts at 150 ms. The h1 paints without waiting for JS, and the JS bundle only adopts it. The correction from v1: "LCP is not delayed by JS" was false for a client-rendered h1. It is true now only because the h1 is prerendered and its reveal is CSS.

**Targets** (Lighthouse mobile, simulated slow 4G, Moto G Power), stated as a hard floor plus a realistic aim:
- **Performance:** floor 85, aim 90+. A dark, motion-heavy SPA with GSAP and 130 KB of JS is realistically 85–95 on simulated mobile; 90+ depends on the prerendered hero and on deferring Lenis/ScrollTrigger init. Accessibility 100, Best Practices 100, SEO 100.
- **LCP:** floor < 2.5 s, aim < 2.0 s. **CLS:** < 0.02 (explicit image dimensions, metric-matched font fallbacks). **TBT:** floor < 200 ms, aim < 150 ms. **INP:** < 200 ms, measured with the Earth active on desktop.
- **Runtime:** 60 fps on the journey scrub on an M1 and about 50+ fps on a mid Android. The Earth stays at a 16 ms frame budget at DPR 1.5.
- **Reporting:** the README reports the live scores honestly, even if below the aim.

Checklist:
- [ ] Semantic landmarks (`header/nav/main/section[aria-labelledby]/footer`), one `h1` (the static one), logical heading order.
- [ ] Skip link. A visible focus ring (2 px `--color-terminator` with 2 px offset) on every interactive element, including the static hero CTAs.
- [ ] Contrast: bone/mist on void ≥ 7:1, dust only for ≥ 14 px mono labels at ≥ 4.5:1. Verify the accent CTA text (void on terminator) is ≥ 8:1. Check text over raster stills against the darkest and lightest regions.
- [ ] `prefers-reduced-motion` covered in every section, as specified in the storyboard, including the CSS-only hero keyframes.
- [ ] `aria-hidden` on decorative SVG/canvas/journey raster; `alt` text on cabin stills (they are meaningful art).
- [ ] Earth: keyboard operable, buttons for viewpoints, canvas description, and the fallback has the same information.
- [ ] Form: labels (not placeholders), `autocomplete` attributes, `inputmode`, errors linked, a live region for step change and submit result (including the 422, 429 countdown and outcome-unknown states), focus management on step change (focus the step heading).
- [ ] Touch targets ≥ 44 px. Layouts verified at 375, 414, 768, 1024, 1280, 1440 and 1920. No horizontal scroll at 375.
- [ ] `lang="en"`, meta description, OG image, theme-color `#050608`, `color-scheme: dark`.
- [ ] With JS disabled, the hero copy and CTAs still render (a side effect of the prerender). The rest of the SPA is not required to work.

## 11. AI_NOTES.md plan

Structure (required by the brief): How Claude was used · Key prompts (3–5, plus CLAUDE.md) · Where Claude got it wrong and how it was fixed · What was written or changed by hand.

Capture as you go, not at the end:
- **Workflow description.** The "ship-crew" multi-agent pipeline: conductor, architect (this plan), an **adversarial debate on the plan before approval** (challengers, defenders and a judge, with its record in `docs/reviews/`), parallel developer agents per area in worktrees, reviewer and visual QA with the design skills (the `Skills:` trailer proves usage), and the checker before "done". Say honestly which model did what.
- **Commit trailers** `AI-Assist: claude | pair | hand` and `Skills: ...` on every commit. At the end, `git log --format='%(trailers:key=AI-Assist)'` produces honest stats for AI_NOTES ("N of M commits hand-written"), and the `Skills` trailer gives skill usage per section.
- **Append a running "Log" section in AI_NOTES.md** in the same commit as the fix whenever a mistake is caught (by review, test or eye). Note what Claude did, how it was detected, the fix, and the lesson.

  Expected candidates to watch for:
  - **Already caught in the plan debate:** v1 did the idempotency lookup only before `FOR UPDATE`, so a retry queued behind its own first attempt would get `CABIN_SOLD_OUT` instead of a replay. Also from v1: the `max-age=30` availability cache defeated the sold-out refetch, the 201 example priced per guest while inventory was per cabin, and the "LCP not delayed by JS" claim.
  - Lenis/ScrollTrigger double-RAF desync.
  - Fresnel shader washing out the limb.
  - zod `.strict()` missing.
  - Race condition without `FOR UPDATE` (the concurrency test proves it).
  - Contrast failures on `dust` or text over stills.
  - The Motion library imported into the landing chunk.
  - Timezone shift on DOB if a `Date` sneaks in.
- **Key prompts** to save verbatim at the time they are used (into the Log), then curate 3–5:
  1. The architect brief (this plan's request) plus the debate brief.
  2. The design-direction prompt for tokens and storyboard.
  3. The shared art prompt template (`art-src/PROMPTS.md`).
  4. The concurrency/idempotency service prompt.
  5. The visual-QA prompt with skills.
- **Hand work** (do this deliberately so the section is real, not invented):
  - Final copywriting edits.
  - Tuning easing values and shader constants by eye.
  - Curating and re-rolling the art stills (under Q6 option A, the generation itself is by hand).
  - Reviewing the generated SQL migration.
  - The capacity transaction review.
  - Responsive fixes found on a real phone.

## 12. Deploy plan and demo video

**Realistic path, verified against the environment:**
- `gh` is logged in.
- wrangler is not installed globally but has a saved OAuth config, so `npx wrangler` works.
- Docker is installed but not running.
- vercel, railway, neonctl, flyctl and psql are not installed or logged in.
- No image-generation API key is present (relevant to Q6 option B).

Steps:
1. **GitHub.** `gh repo create veyra-orbital --public --source . --push` on day 1 after the foundation commits.
2. **Postgres: Neon.** Sign up in the browser, create a `veyra` project (eu-central), and take the pooled `DATABASE_URL`. A Neon `dev` branch is the fallback for local dev if Docker is not started.
3. **API: Railway** (pending Q1).
   - Install with `npx @railway/cli login` (browser).
   - Create a service from the GitHub repo with **root directory = repo root**, so the pnpm workspace and `packages/shared` are in the build context. Config file path: `apps/api/railway.json`. Watch paths: `apps/api/**` and `packages/shared/**`.
   - Build: `pnpm install --frozen-lockfile && pnpm --filter @veyra/api build`. tsup inlines `@veyra/shared` into `apps/api/dist`.
   - Pre-deploy: `node apps/api/dist/db/migrate.js && node apps/api/dist/db/seed.js`.
   - Start: `node apps/api/dist/server.js`.
   - Healthcheck path `/api/health`.
   - Env: `DATABASE_URL`, `CORS_ORIGINS=https://veyra-orbital.pages.dev`, `NODE_ENV=production`, `GIT_SHA`, `TRUSTED_PROXY_HOPS=1`.
   - **Fallback:** a Render blueprint (`render.yaml`) with the same root and commands, plus `keepalive.yml`.
4. **Web: Cloudflare Pages.**
   - Per the known wrangler bug, create the project via the API, not `wrangler pages project create`: POST `accounts/<id>/pages/projects` with `{"name":"veyra-orbital","production_branch":"main"}`, using the OAuth token from `~/Library/Preferences/.wrangler/config/default.toml`.
   - Then `VITE_API_URL=https://<railway-host> pnpm --filter @veyra/web build && npx wrangler pages deploy apps/web/dist --project-name veyra-orbital --branch main`. The build runs `prerender-hero`, and `build-art` output is committed under `public/art`.
   - Leave `404.html` out of dist so the SPA fallback serves `/reserve`. A missing hashed chunk is then handled by `lazyWithRetry`.
   - `public/_headers`: immutable caching for `/assets/*` and `/art/*`; `index.html` gets `no-cache`. Also CSP (`default-src 'self'; connect-src 'self' <api>; img-src 'self' data:; style-src 'self' 'unsafe-inline'`), `Referrer-Policy` and `Permissions-Policy`.
5. **Smoke checklist after each deploy:**
   - `curl /api/health`, and check the logged client IP against the caller's real IP (verifies `TRUSTED_PROXY_HOPS`).
   - From the Pages origin, read the `X-Request-Id` and `Retry-After` response headers in DevTools (verifies CORS expose).
   - `curl -I /api/availability` shows `Cache-Control: no-store`.
   - Book a seat on prod.
   - Re-POST with the same key, which should return a 200 replay with `Idempotent-Replayed: true`. Re-POST the same key with a changed body, which should return a 422.
   - View source on `/` and confirm the h1 is in the HTML.
   - Run Lighthouse mobile on the live URL and paste the scores into the README.

**Demo video (about 4 min):**
1. 0:00–0:20: open the live URL cold and let the hero play untouched. One sentence on the concept ("an observation deck, not a rocket ad").
2. 0:20–1:15: scroll the journey slowly, pointing out the telemetry HUD, the four chapters and the art layers on one state function. Then toggle the DevTools reduced-motion emulation and show the same chapters as static frames.
3. 1:15–1:50: in the Earth centrepiece, drag, click "Aurora over Norway", and scrub days. Show the 375 px device view with the fallback and carousel cabins.
4. 1:50–2:10: tiers and FAQ, then deep-link "Reserve Meridian".
5. 2:10–3:00: the reserve flow.
   - Trigger validation errors, including the age rule on step 3.
   - Pick the last Zenith seat in two tabs and submit both. One succeeds; the other gets the "just sold out" recovery path with fresh counts.
   - Double-click submit, which still produces one reservation.
   - Go offline in DevTools mid-submit, come back and Retry, which returns the same reservation.
   - Show the success reference, then `select` the row in the Neon console.
6. 3:00–4:15: **code I'm proud of: `apps/api/src/services/reservations.ts` plus `test/concurrency.test.ts`.** Cover:
   - the idempotency fast path and the **re-check after `FOR UPDATE`** (and why: the debate caught the retry-gets-sold-out bug);
   - request-hash reuse detection and the 422;
   - rollback-then-reread on 23505;
   - the partial unique index as the last line of defence;
   - the tests: 10 parallel requests at 1 remaining seat, and two same-key requests giving 201 + 200.

   This is directly NexaPay's domain (payments idempotency). Backup if time allows: `journeyState(p)`, one pure function driving the GSAP scrub, the raster layers and the reduced-motion frames.
7. 4:15–4:30: AI_NOTES highlights and close.

---

Regression risk / feature docs: greenfield project. There are no `docs/features/` yet; qa-lead should seed `docs/features/landing.md` and `docs/features/reservations.md` after the first ship. Dependent flows for visual QA:
- landing → `/reserve?cabin=` deep links;
- availability → final CTA "next window" tag;
- `/reserve` sold-out → step 2 with fresh counts;
- lost response → retry or 422 already-held state.
