# VEYRA ORBITAL

Launch site for a fictional private space station, with a four-step "Reserve a seat" flow backed by a Node API and PostgreSQL. Built as a test task: see `docs/BRIEF.md` for the brief and `docs/plan.md` for the architecture plan.

Live site: _TBD_ · API: _TBD_

## Run it

Everything runs in Docker.

```bash
cp .env.example .env
docker compose up --build
```

- web: http://localhost:5173
- api: http://localhost:3001/api/health
- postgres: named volume `postgres-data`, migrations run when the API starts

At the moment only the `postgres` service is enabled; the `api` and `web` services are added to `docker-compose.yml` as their Dockerfiles land.

### Without Docker for the apps

Requires Node 22 and pnpm 10, with Postgres from `docker compose up postgres`.

```bash
pnpm install
pnpm dev
```

| Script           | What it does                                |
| ---------------- | ------------------------------------------- |
| `pnpm dev`       | run all workspace dev servers               |
| `pnpm build`     | build every package                         |
| `pnpm test`      | run unit and integration tests              |
| `pnpm lint`      | ESLint (flat config, react-hooks, jsx-a11y) |
| `pnpm typecheck` | `tsc` in every package                      |

## Layout

| Path              | Package         | Role                                           |
| ----------------- | --------------- | ---------------------------------------------- |
| `apps/web`        | `@veyra/web`    | Vite, React, Tailwind landing and reserve flow |
| `apps/api`        | `@veyra/api`    | Hono, Drizzle, PostgreSQL                      |
| `packages/shared` | `@veyra/shared` | zod schemas, catalog, quote, error codes       |

## Architecture

_TBD: sketch, key decisions (idempotent capacity transaction, shared schemas), Lighthouse scores._

## AI

See [AI_NOTES.md](./AI_NOTES.md).
