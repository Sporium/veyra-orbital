# VEYRA ORBITAL

**Live:** https://veyra-orbital.pages.dev · API: https://veyra-orbital-ektf.onrender.com/api/health

Launch site for a fictional private space station in low Earth orbit: week-long stays, first flights 2031. A pinned scroll journey (launch, orbit, station, return), a live rotatable Earth, three mission tiers, an FAQ, and a four-step "Reserve a seat" flow that saves to PostgreSQL through our own Node API.

Built as the NexaPay full-stack test task (`docs/BRIEF.md`). The architecture plan is `docs/plan.md`, the design addendum is `docs/design-v3.md`, and how Claude Code was used is in [AI_NOTES.md](./AI_NOTES.md).

Live site: https://veyra-orbital.pages.dev · API: https://veyra-orbital-ektf.onrender.com (deploy steps: [docs/DEPLOY.md](./docs/DEPLOY.md)). The free API host sleeps when idle, so the first booking after a quiet spell can take about 50 seconds. A 35-second promo film is in [veyra-orbital-promo.mp4](./veyra-orbital-promo.mp4); its sources are in `docs/video/`.

## Screenshots

TODO (human): capture these and save them under `docs/img/`, then replace this list with image embeds.

- `docs/img/hero.png` hero, 1440 wide
- `docs/img/journey.png` pinned journey, chapter 2 (orbit)
- `docs/img/earth.png` Earth centrepiece with viewpoint chips
- `docs/img/missions.png` the three tiers
- `docs/img/reserve.png` reserve flow, review step
- `docs/img/mobile.png` 375 wide hero and reserve

## Stack and why

| Layer  | Choice                                             | Why                                                                                                                                 |
| ------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Web    | React 19, TypeScript, Vite, Tailwind v4            | The brief's stack; Vite gives a static build that is cheap to host and lets the hero be prerendered into `index.html`.              |
| Motion | GSAP + ScrollTrigger, Lenis, Motion (reserve flow) | Pinned scroll scrubbing needs ScrollTrigger; one shared frame loop (`lib/fx/ticker.ts`) drives GSAP and Lenis so they never desync. |
| 3D     | three.js, lazy chunk                               | The Earth is loaded after first paint and falls back to a static render on touch, low GPU tier or WebGL context loss.               |
| Forms  | react-hook-form + zod                              | One schema package validates in the browser and again in the API.                                                                   |
| API    | Hono, Node 22                                      | Small, typed, fast to read in a live code review.                                                                                   |
| DB     | PostgreSQL 17, Drizzle (migrations), `pg` pool     | Capacity and idempotency are database guarantees (row lock, unique indexes, check constraints), not application hopes.              |
| Shared | `@veyra/shared`                                    | zod schemas, catalog, integer-money helpers, `quoteTotalMinor`, error codes, the age rule. One source of truth for both sides.      |
| Tests  | Vitest, Testing Library, real Postgres for the API | Concurrency behaviour must be tested against a real database.                                                                       |
| Deploy | Docker images, nginx for the static web            | The same images run locally and on the host.                                                                                        |

Money is integer minor units of a fictional currency, Veyra Credits (VC), 100 minor per VC. Tiers are priced per cabin: Horizon VC 2.45M (1 guest), Meridian VC 3.8M (up to 2), Zenith VC 6.2M (up to 2).

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    L[Landing: static hero, journey, Earth, tiers, FAQ]
    R["/reserve: 4 steps, RHF + zod"]
    K[(sessionStorage draft + idempotency key)]
  end
  subgraph Shared["@veyra/shared"]
    S[zod schemas, age rule, quoteTotalMinor, error codes]
  end
  subgraph API["Hono API (Node 22)"]
    RL[rate limit + body limit + CORS]
    V[two-stage validation + request hash]
    T[booking transaction]
  end
  PG[(PostgreSQL)]
  L -->|GET /api/availability no-store| RL
  R --> K
  R -->|POST /api/reservations + Idempotency-Key| RL --> V --> T --> PG
  S -.imported by.-> R
  S -.bundled into.-> V
```

### The idempotent booking transaction

`apps/api/src/services/reservations.ts` (`createReservation`). Read Committed, one row lock per cabin per departure.

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  participant D as Postgres
  C->>A: POST (Idempotency-Key K, body hash H)
  A->>D: find reservation by K (no transaction)
  alt found, same hash
    A-->>C: 200 replay (Idempotent-Replayed: true)
  else found, other hash
    A-->>C: 422 IDEMPOTENCY_KEY_REUSED (+ existing reference)
  else not found
    A->>D: BEGIN; SELECT departure_cabins FOR UPDATE
    A->>D: find by K again (after the lock)
    Note over A,D: a same-key request that committed while we waited is visible now
    A->>D: count active reservations vs cabin total
    alt full
      A-->>C: 409 CABIN_SOLD_OUT with fresh counts
    else free
      A->>D: INSERT reservation
      alt unique violation 23505
        A->>D: ROLLBACK, re-read by K on the same connection
        A-->>C: 200 replay, or 409 DUPLICATE_RESERVATION
      else ok
        A->>D: COMMIT
        A-->>C: 201
      end
    end
  end
```

Guarantees and where they live:

- No overselling: the `FOR UPDATE` lock serialises bookings for one cabin row; capacity is counted, not stored (`cabinsRemaining = total - active reservations`).
- Retry safety: the re-check after the lock means a retry queued behind its own first attempt gets the stored reservation, not `CABIN_SOLD_OUT`. This was found in the plan debate (see AI_NOTES).
- Duplicates: a partial unique index on `(departure_id, lower(lead_email)) where status <> 'cancelled'` is the last line of defence.
- Key reuse: the request hash covers the zod-normalised body, so whitespace and key order never cause a false 422.
- Dates are `YYYY-MM-DD` strings end to end (no `Date`, no timezone shift on the age boundary).
- Client side: the idempotency key lives in the session draft, is persisted before the request, and is rotated only after a definitive rejection (`apps/web/src/features/reserve/state/idempotency.ts`).

API surface:

| Endpoint                 | Behaviour                                                                                                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`        | `{status, db, version, time}`; logs the resolved client IP once per process (to verify `TRUSTED_PROXY_HOPS`).                                                                                                                                                 |
| `GET /api/availability`  | Departures with `cabinsTotal`, `cabinsRemaining`, `pricePerCabinMinor`; `Cache-Control: no-store`; 60 per minute per IP.                                                                                                                                      |
| `POST /api/reservations` | 201 new, 200 replay, 400 validation (with `details[].path`), 404, 409 (`CABIN_SOLD_OUT`, `DUPLICATE_RESERVATION`, `DEPARTURE_CLOSED`), 413, 415, 422, 429 (with `Retry-After` and `retryAfterSeconds`). 5 per minute and 20 per hour per IP. Body limit 8 KB. |

## Run it

Requires Docker. Postgres, the API and the web (nginx) run in compose; migrations and the seed run when the API container starts.

```bash
cp .env.example .env
docker compose up -d --build        # postgres + api + web
curl localhost:3001/api/health      # {"status":"ok","db":"ok",...}
open http://localhost:5174          # the site (nginx); /reserve is the booking flow
```

`VITE_API_URL` (default `http://localhost:3001`) is baked into the web image at build time, so change it and rebuild. The API allows the origins `http://localhost:5173` (dev server) and `http://localhost:5174` (compose web) by default (`CORS_ORIGINS`). `GIT_SHA` is passed to the API image and shows as `version` in `/api/health`.

Dev server instead of the web container (Node 22, pnpm 10), http://localhost:5173, style guide at /_kit:

```bash
pnpm install
pnpm --filter @veyra/web dev
```

Without Docker for the API: start `docker compose up -d postgres`, then `pnpm --filter @veyra/api dev` (reads `DATABASE_URL`).

### Environment variables

From `.env.example`.

| Variable                                                             | Default                                       | Used by               | Meaning                                                                                                             |
| -------------------------------------------------------------------- | --------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | `veyra` / `veyra` / `veyra` / `5432`          | compose               | Postgres container.                                                                                                 |
| `API_PORT`                                                           | `3001`                                        | compose               | Host port of the API.                                                                                               |
| `DATABASE_URL`                                                       | `postgres://veyra:veyra@localhost:5432/veyra` | api                   | Connection string. Inside compose the host is `postgres`.                                                           |
| `CORS_ORIGINS`                                                       | `http://localhost:5173,http://localhost:5174` | api                   | Comma-separated exact origins. Required (non-empty) when `NODE_ENV=production`.                                     |
| `TRUSTED_PROXY_HOPS`                                                 | `0` in `.env.example` (API code default `1`)  | api                   | Reverse proxies in front of the API; the client IP is read from `X-Forwarded-For` that many entries from the right. |
| `NODE_ENV`                                                           | `development`                                 | api                   | `production` enforces `CORS_ORIGINS`.                                                                               |
| `GIT_SHA`                                                            | `dev`                                         | api                   | Reported by `/api/health`.                                                                                          |
| `PORT`                                                               | `3001`                                        | api                   | API listen port.                                                                                                    |
| `WEB_PORT`                                                           | `5174`                                        | compose (web service) | Host port of the web container.                                                                                     |
| `VITE_API_URL`                                                       | `http://localhost:3001`                       | web build             | API origin baked into the web build (also drives the CSP `connect-src`).                                            |
| `VITE_SITE_URL`                                                      | `https://veyra-orbital.example`               | web build             | Public origin for `SITE.url`, `robots.txt` and `sitemap.xml`.                                                       |
| `VITE_FX`                                                            | `on`                                          | web build             | `off` drops the fx chunk (emergency calm site).                                                                     |

### Scripts

| Script                                     | What it does                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `pnpm dev`                                 | all workspace dev servers                                                                 |
| `pnpm build`                               | build every package                                                                       |
| `pnpm test`                                | unit and integration tests (the API tests need Postgres: `docker compose up -d postgres`) |
| `pnpm lint`                                | ESLint (flat config, react-hooks, jsx-a11y)                                               |
| `pnpm typecheck`                           | `tsc` in every package                                                                    |
| `pnpm format` / `pnpm format:check`        | Prettier                                                                                  |
| `pnpm --filter @veyra/api db:sync-catalog` | push catalog dates, totals and prices over existing rows (the start seed is insert-only)  |
| `pnpm --filter @veyra/web art`             | rebuild the graded NASA art (see `apps/web/art-src/SOURCES.md`)                           |

## Layout

| Path              | Package         | Role                                           |
| ----------------- | --------------- | ---------------------------------------------- |
| `apps/web`        | `@veyra/web`    | Vite, React, Tailwind landing and reserve flow |
| `apps/api`        | `@veyra/api`    | Hono, Drizzle, PostgreSQL                      |
| `packages/shared` | `@veyra/shared` | zod schemas, catalog, quote, error codes       |

Package notes: [apps/web/README.md](./apps/web/README.md) (file map and rules), [apps/api/README.md](./apps/api/README.md) (seeding).

## Tests

Counts from a real run (`docker compose up -d postgres && pnpm test`, 2026-12-04, measured before the last docs commits):

| Package         | Files | Tests |
| --------------- | ----- | ----- |
| `@veyra/shared` | 11    | 62    |
| `@veyra/web`    | 50    | 268   |
| `@veyra/api`    | 14    | 74    |
| Total           | 75    | 404   |

Tests read `DATABASE_URL` (default `localhost:5432`); if you change `POSTGRES_PORT` in `.env`, export `DATABASE_URL` to match.

The API tests run against a real, isolated Postgres database. `apps/api/src/test/concurrency.test.ts` covers: 10 parallel bookings for the last Zenith cabin give exactly one 201; a two-seat cabin is never oversold; two parallel same-key requests on the last seat give 201 + 200 and one row; many parallel same-key requests give one row; the same key on another cabin gives 201 + 422; one email on two cabins in parallel gives one 201 and one `DUPLICATE_RESERVATION`. There is no browser end-to-end suite (no Playwright); the web has jsdom flow tests for the reserve steps and the submit outcomes. CI (`.github/workflows`) runs lint, format check, typecheck, tests and build with a Postgres service.

## Performance and accessibility

Only measured numbers are listed. They are not a promise about the deployed site (not deployed yet).

- Prod build, mobile throttling, headless profile: `/` CLS 0, LCP about 3.55 s. `/reserve` CLS 0.044, LCP about 5.3 s. These are above the plan's targets (LCP < 2.5 s, CLS < 0.02); they were measured on a dev/headless profile, not on a device.
- Lighthouse mobile accessibility: 96 on `/` and 95 on `/reserve`. This was measured before a later contrast fix (the `dust` text colour was raised to `#8a857b`); it has not been re-run, so no newer score is claimed.
- JS: entry about 110.7 KB gzip. The three.js Earth chunk is about 134.8 KB gzip and loads lazily. `/reserve` is about 56 KB gzip plus a 28 KB zod chunk. The reserve chunk budget was re-baselined (plan said 70 KB extra) because the `@veyra/shared` barrel pulls zod into the route; the landing does not download zod.
- The hero (h1, subline, CTAs) is static HTML in `index.html` with a CSS-only reveal and a JS-free boot, with metric-matched font fallbacks to keep layout shift down.

Accessibility measures in the code: skip link, one `h1`, landmarks (footer is `contentinfo` on every route), visible focus ring, labelled form fields with linked errors, focus moved to the first invalid field after a failed Continue, live regions for step and submit results, keyboard-operable FAQ accordion (roving arrow keys), hidden landing hero removed from the accessibility tree on other routes.

### Motion levels

| Level     | How to get it                                                                                          | What you get                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `full`    | default                                                                                                | everything: smooth scroll, cursor, magnetic CTAs, glyph scramble, sunrise floods |
| `calm`    | `?calm=1` (kept for the session), the footer Motion toggle, or an automatic downgrade when frames drop | the calm version of every effect; use it for screen recording                    |
| `reduced` | `?motion=reduced`, or the OS "reduce motion" setting                                                   | static frames for every journey chapter, fades instead of movement               |

`?motion=full|calm|reduced` overrides everything and is for testing. Layout is checked from 375 px up.

## Try the edge cases

Seed data: 8 quarterly departures, 2031 to 2032. Each has Horizon x4, Meridian x2, Zenith x1.

In the UI (`/reserve`):

- Sold out: book the only Zenith cabin on a departure, then open a second tab, choose the same departure and Zenith and submit with another email. The second submit gets "just sold out" with fresh counts and a way back to step 2.
- Age rule: on step 3 enter a date of birth that makes the guest 17 (or 76) on the launch day of the chosen departure (for 14 Mar 2031, born 15 Mar 2013 is rejected, born 14 Mar 2013 is accepted). The check is on launch day, not today.
- Double click on Reserve: still one reservation. Go offline in DevTools mid-submit, return and Retry: same reservation.
- Honeypot: the hidden `website` field is for bots; filling it returns a normal-looking 201 and stores nothing.

With curl (verified on 2026-12-04 against the compose API; needs `python3` to read the departure id; wait a minute between runs because of the rate limit):

```bash
API=http://localhost:3001
DEP=$(curl -s $API/api/availability | python3 -c 'import sys,json;print(json.load(sys.stdin)["departures"][0]["id"])')
body() { echo "{\"departureId\":\"$DEP\",\"cabin\":\"zenith\",\"guests\":1,
  \"lead\":{\"firstName\":\"Ada\",\"lastName\":\"Lind\",\"email\":\"$1\",\"country\":\"SE\",\"dateOfBirth\":\"$2\"},
  \"consent\":{\"terms\":true,\"medicalScreening\":true},\"website\":\"\"}"; }
post() { curl -s -w ' -> %{http_code}\n' -X POST $API/api/reservations \
  -H 'content-type: application/json' -H "Idempotency-Key: $1" -d "$2"; }
K=$(uuidgen | tr A-Z a-z)

post $K "$(body a1@example.com 1980-04-02)"                       # 201 created
post $K "$(body a1@example.com 1980-04-02)"                       # 200 replay, same body
post $K "$(body a2@example.com 1980-04-02)"                       # 422 IDEMPOTENCY_KEY_REUSED (+ existing reference)
post $(uuidgen | tr A-Z a-z) "$(body b1@example.com 1980-04-02)"  # 409 CABIN_SOLD_OUT, zenith 0 left
post $(uuidgen | tr A-Z a-z) "$(body c1@example.com 2013-03-15)"  # 400 lead.dateOfBirth: must be 18 on launch day
# 429: more than 5 POSTs within a minute, then Retry-After and retryAfterSeconds
```

Reset the demo data: `docker compose exec postgres psql -U veyra -c "delete from reservations"`.

## Known limitations

Honest list of what was cut or is not verified.

Cut for time (from the plan's cut-list and later decisions):

- Cabins drag gallery (cabins are a scroll-snap track on small screens and a grid from `lg`).
- Window-view dialog for cabins.
- Earth 7-day scrubber and the cloud layer.
- Hero readout hand-off flight into the journey.
- Bottom-sheet summary on mobile reserve (it is an inline summary).
- Limb plate on `/reserve`.

Other:

- Live deployment: web on Cloudflare Pages, API on Render (free plan, sleeps after inactivity: the first request after a pause can take about a minute), PostgreSQL on Neon. No Lighthouse run against the live URL yet; the measured numbers above come from a local production build.
- The generated security headers (CSP, `Referrer-Policy`, `Permissions-Policy`) were seen on `/` from the nginx image; they were not exercised in a browser against nginx, and the Cloudflare `_headers` variant has not been run on Cloudflare.
- The rate limiter is in memory, per API instance. A shared store is the scale path.
- Lighthouse accessibility scores predate the contrast fix and were not re-run.
- The live build sets `VITE_SITE_URL=https://veyra-orbital.pages.dev`, so `robots.txt`, `sitemap.xml` and `SITE.url` use it. Local builds keep the placeholder `https://veyra-orbital.example`.
- The mailto addresses (press, careers, hello, reservations at `veyra-orbital.example`) are fictional; the `.example` TLD never resolves. They live in `CONTACT` in `apps/web/src/content/site.ts`.
- No Playwright end-to-end tests; the multi-tab sold-out case is covered by the API concurrency tests and by hand.
- `TRUSTED_PROXY_HOPS` for the chosen host is a guess until checked on day 1 (see `docs/DEPLOY.md`).

## Credits

Imagery: NASA (public domain). Astronaut photography: ISS Crew Earth Observations, NASA/JSC. Maps: NASA Earth Observatory / Blue Marble Next Generation and Black Marble 2016 (Suomi NPP VIIRS). No NASA endorsement is implied. Image ids and where each is used: `apps/web/art-src/SOURCES.md`. Fonts (Newsreader, Geist, Geist Mono) are self-hosted. VEYRA ORBITAL is fictional.

## AI

See [AI_NOTES.md](./AI_NOTES.md).
