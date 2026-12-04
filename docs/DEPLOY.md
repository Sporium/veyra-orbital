# Deploy: the same Docker images on a free host

Goal: a public URL for the web and the API, using the same images that run locally. Nothing here has been executed yet: no host account, project or token exists in the repo. Steps marked VERIFY need a check on the first deploy.

Topology: API container (Railway) + Postgres (Neon or the host's) + web (Cloudflare Pages, or the nginx image).

Contents of the repo that matter:

- `apps/api/Dockerfile`: build context is the repo root (it needs `packages/shared`). The container command is `node dist/migrate.js && node dist/seed.js && exec node dist/server.js`, so migrations and an insert-only seed run on every start, then the server starts. Health check path: `/api/health`.
- `apps/web/Dockerfile`: build context is the repo root; build args `VITE_API_URL` and `VITE_FX`; serves static files with nginx, with the CSP and security headers included by `nginx.conf`.

## 0. Prerequisites

- [ ] `gh` logged in, repo pushed to GitHub as `veyra-orbital` (public).
- [ ] CI green on `main` (`.github/workflows`).
- [ ] Decide the final public names now, because they feed three settings: the API origin (Railway), the web origin (Pages), and the CORS list.

## 1. Postgres

Option A, Neon (recommended for a free tier that does not sleep the DB for long):

1. Create a project `veyra` in a region near the API (eu-central).
2. Copy the pooled connection string. It looks like `postgres://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require`.
3. This is `DATABASE_URL` for the API. The API uses a `pg` pool and plain SQL transactions with `FOR UPDATE`, which work through Neon's pooler in transaction mode because each request holds one connection for the whole transaction. VERIFY on day 1 by running the concurrency flow once against the deployed API (README, "Try the edge cases").

Option B, the host's Postgres (Railway "Add PostgreSQL"): reference its `DATABASE_URL` variable from the API service. Fewer moving parts, but data lives on the host's free plan.

Migrations are applied by the API container on start. To run them by hand: `DATABASE_URL=... pnpm --filter @veyra/api exec tsx src/db/migrate.ts`.

## 2. API on Railway (primary)

1. New project, Deploy from GitHub repo `veyra-orbital`.
2. Service settings:
   - Root directory: the repository root (leave empty), so `packages/shared` is in the build context.
   - Builder: Dockerfile, Dockerfile path `apps/api/Dockerfile`.
   - Watch paths (optional): `apps/api/**`, `packages/shared/**`, `pnpm-lock.yaml`.
   - Start command: leave empty; the Dockerfile `CMD` migrates, seeds and starts.
   - Health check path: `/api/health`.
3. Variables (from `.env.example`, production values):

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | the Neon pooled string, or the Railway Postgres reference |
   | `NODE_ENV` | `production` |
   | `CORS_ORIGINS` | the exact web origin, e.g. `https://veyra-orbital.pages.dev` (comma-separated for more; no trailing slash). The API refuses to start in production without it. |
   | `TRUSTED_PROXY_HOPS` | `1` (see below) |
   | `GIT_SHA` | the commit sha (shown by `/api/health`; Railway also provides `RAILWAY_GIT_COMMIT_SHA`, which can be referenced) |
   | `PORT` | leave unset; Railway injects it and the API reads it |

   Do not set `POSTGRES_*`, `API_PORT`, `WEB_PORT`, `VITE_*` on the API service; they are for compose and the web build.

4. Generate a public domain for the service (Settings, Networking, Generate domain). This is the API origin used below as `https://<api-host>`.

### TRUSTED_PROXY_HOPS

Use `1`: Railway terminates TLS at its edge proxy, and the API takes the client IP from the entry one place from the right in `X-Forwarded-For`. VERIFY with the `/api/health` IP log on day 1 (this value is an assumption until then):

```bash
curl -s https://<api-host>/api/health
# then read the service log line "client_ip_resolved"
```

The line logs `ip` (what the API will rate-limit on), `forwardedFor` (the raw header) and `hops`. `ip` must equal your public IP (check with `curl ifconfig.me`). If `ip` is a Railway internal address, the hop count is too low; if it is a value you could have forged, too high. Change `TRUSTED_PROXY_HOPS` and redeploy until `ip` is your real address. The log is written once per process, so redeploy before checking again. Never set a number larger than the real proxy count, because the left side of `X-Forwarded-For` is client-controlled.

## 3. Web

The API origin is baked into the web build (`VITE_API_URL`), and the same value is written into the CSP `connect-src`. Build after the API domain exists.

Before building, set the public origin:

- [ ] `apps/web/public/robots.txt` ends with `Sitemap: https://veyra-orbital.example/sitemap.xml`, a placeholder host. Replace it with the real web origin, or delete the line. No `sitemap.xml` exists in `apps/web/public`; either add one or delete the line.
- [ ] `apps/web/src/content/site.ts` has `SITE.url = 'https://veyra-orbital.example'` for canonical and OG tags, and its comment mentions `VITE_SITE_URL`. VERIFY whether the build reads `VITE_SITE_URL` (only the type declaration was found); if not, edit `SITE.url`. Placeholder `mailto:` addresses in the footer also use `veyra-orbital.example`.

### Option A: Cloudflare Pages (primary for the web)

`wrangler pages project create` fails in this setup (known issue), so create the project with a direct API call, then deploy with wrangler.

1. Find the account id (Cloudflare dashboard, or `npx wrangler whoami`).
2. Get an API token: either create one in the dashboard with the "Cloudflare Pages: Edit" permission, or reuse the OAuth token that wrangler saved after `npx wrangler login` (macOS path: `~/Library/Preferences/.wrangler/config/default.toml`, key `oauth_token`). Keep it in a shell variable, never in the repo.
3. Create the project:

   ```bash
   export CF_ACCOUNT_ID=<account id>
   export CF_API_TOKEN=<token>
   curl -sS -X POST "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/pages/projects" \
     -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
     --data '{"name":"veyra-orbital","production_branch":"main"}'
   ```

   `"success": true` in the response means it exists. The default origin is `https://veyra-orbital.pages.dev` (if the name is taken Cloudflare adds a suffix; use the actual `subdomain` from the response in `CORS_ORIGINS`).
4. Build with the API origin and deploy the static output:

   ```bash
   pnpm install --frozen-lockfile
   VITE_API_URL=https://<api-host> pnpm --filter @veyra/web build
   npx wrangler pages deploy apps/web/dist --project-name veyra-orbital --branch main
   ```

   The build writes `dist/_headers` (CSP computed from the final `index.html`, `Referrer-Policy`, `Permissions-Policy`) and keeps no `404.html`, so unknown paths such as `/reserve` serve `index.html` (SPA fallback).
5. Set `CORS_ORIGINS` on the API to the Pages origin if you have not, and redeploy the API.

### Option B: the nginx image (any container host)

Use the same Dockerfile you run locally, with the API origin as a build arg:

```bash
docker build -f apps/web/Dockerfile --build-arg VITE_API_URL=https://<api-host> -t veyra-web .
```

Deploy it as a second Railway or Render service from the same repo (Dockerfile path `apps/web/Dockerfile`, root = repo root, build variable `VITE_API_URL`, container port 80). Then `CORS_ORIGINS` is that service's origin. nginx serves `/assets/` with immutable caching, `index.html` with `no-cache`, and includes the security headers in every location. The `_headers` and `security-headers.inc` build artefacts return 404 from nginx on purpose.

## 4. Alternatives for the API

Render (free web service, sleeps after inactivity, so the first request is slow; consider a keep-alive ping):

1. New Web Service from the repo, runtime Docker, Dockerfile path `apps/api/Dockerfile`, root = repo root.
2. Same variables as the table above. Health check path `/api/health`. Render sets `PORT`.
3. Behind Render's proxy the hop count is also expected to be `1`; run the same `client_ip_resolved` check.

Fly.io: `fly launch --dockerfile apps/api/Dockerfile --no-deploy` from the repo root, set `internal_port = 3001` and an HTTP health check on `/api/health` in `fly.toml`, `fly secrets set DATABASE_URL=... CORS_ORIGINS=... TRUSTED_PROXY_HOPS=1 NODE_ENV=production`, then `fly deploy`. Fly's proxy adds a client address header differently from Railway's; VERIFY the hop count the same way.

## 5. Smoke checklist after each deploy

Replace `API` and `WEB`.

```bash
API=https://<api-host>
WEB=https://<web-host>
```

- [ ] Health: `curl -s $API/api/health` returns `{"status":"ok","db":"ok","version":"<sha>",...}`.
- [ ] Client IP: the `client_ip_resolved` log line shows your real IP (TRUSTED_PROXY_HOPS check above).
- [ ] Availability is not cacheable: `curl -sI $API/api/availability | grep -i cache-control` shows `no-store`. Body lists departures with `cabinsRemaining`.
- [ ] Seed ran: availability returns 8 departures (VO-31-03 to VO-32-12).
- [ ] CORS preflight allows the web origin and the key header:

  ```bash
  curl -si -X OPTIONS $API/api/reservations \
    -H "Origin: $WEB" -H "Access-Control-Request-Method: POST" \
    -H "Access-Control-Request-Headers: content-type,idempotency-key" | grep -i '^access-control'
  ```

  Expect `access-control-allow-origin: $WEB` and `idempotency-key` in `access-control-allow-headers`. A different `Origin` must not be echoed.
- [ ] Browser, from `$WEB`: open DevTools Network on a reservation. The response exposes `X-Request-Id`; on a 429 it exposes `Retry-After` (`access-control-expose-headers: Retry-After,Idempotent-Replayed,X-Request-Id`).
- [ ] Book a seat in the UI and confirm the row in the database (Neon SQL editor: `select reference, cabin, lead_email from reservations order by created_at desc limit 5;`).
- [ ] POST replay returns 200 with `Idempotent-Replayed: true`, and the same key with another body returns 422 (README "Try the edge cases" gives the curl sequence; wait a minute between runs, the limit is 5 POST per minute per IP). Delete the test rows afterwards.
- [ ] Headers on the web: `curl -sI $WEB/ | grep -iE 'content-security-policy|referrer-policy|permissions-policy|cache-control'`. The CSP `connect-src` must include the API origin. Open the site with DevTools Console open: no CSP violation reports on `/` and `/reserve`.
- [ ] Deep link: `curl -s -o /dev/null -w '%{http_code}\n' $WEB/reserve` is `200` and reload of `$WEB/reserve?cabin=meridian` in the browser shows the reserve page (SPA fallback).
- [ ] The hero is in the HTML: `curl -s $WEB/ | grep -o '<h1[^>]*>'` prints the h1.
- [ ] `curl -s $WEB/robots.txt` shows the real sitemap host (or no sitemap line).
- [ ] A hashed asset has immutable caching: `curl -sI $WEB/assets/<any>.js | grep -i cache-control`.
- [ ] Lighthouse mobile on the live URL for `/` and `/reserve`. Paste the scores into the README, replacing the "not deployed yet" note, and say which profile was used.
- [ ] Put the live URLs into the README header (`Live site`, `API`) and into the video script.

## 6. Rollback and housekeeping

- Railway keeps previous deployments: redeploy the last good one from the Deployments tab. Migrations are additive and the seed is insert-only, so a redeploy does not reset data.
- To reset demo data: `delete from reservations;` (do not drop departures).
- To change prices or totals on a running database, use `node dist/seed.js --sync` inside the container (`apps/api/README.md`); the start seed never overwrites operator changes.
