# @veyra/api

## Seeding

The container runs `migrate` then `seed` on every start. The start seed is insert-only: it
creates missing departures and cabin rows but never overwrites existing ones, so operator
changes made in psql (for example `total = 0` to stop sales, or a price override) survive
restarts.

To push the shared catalog (dates, cabin totals, prices) over existing rows, run it explicitly:

```sh
pnpm --filter @veyra/api db:sync-catalog
```

Inside the running container: `docker compose exec api node dist/seed.js --sync`.
