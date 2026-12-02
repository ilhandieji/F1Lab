# Data pipeline

F1Lab reads the [F1DB](https://github.com/f1db/f1db) PostgreSQL release (CC BY 4.0) from the `public` schema.
Everything F1Lab adds lives in the separate `f1lab` schema, so importing a new F1DB release never touches it.

## One-time setup (local and VPS)

Review, then apply, the manual SQL files in order:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/manual/driver_portrait.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/manual/f1lab_schema.sql
```

Rules for tables in `f1lab`:

- They reference F1DB rows by id value only, never with a foreign key. A foreign key into `public` would block the F1DB import from dropping its tables.
- Views that read F1DB tables go in `prisma/manual/f1lab_views.sql`. The importer drops `f1lab` views before the import and re-applies that file afterwards.

## Updating F1DB

```bash
pnpm f1db:update:dry-run   # downloads the latest release and checks it, changes nothing
pnpm f1db:update           # imports it into the local database
node scripts/f1db-update.mjs --production --yes-production   # PRODUCTION_DATABASE_URL
pnpm revalidate f1db       # clears cached pages on the running site
```

The import runs in one transaction (`psql --single-transaction`). If anything fails, the old data stays.
`driver_portrait` keeps all its rows: its foreign key to `driver` is dropped for the import and added back.
If a new release removed a driver id that still has portraits, the import stops with the list of ids and changes nothing.
The installed release tag is stored in `f1lab.sync_state` (`source = 'f1db'`, `scope = 'release'`).

## Cache invalidation

Cached data functions tag their results (`src/lib/cache/tags.ts`): `f1db`, `portraits`, `media`, `laps`, `weather`, `wiki`,
plus entity tags such as `driver:max-verstappen`, `constructor:ferrari`, `season:2026`, `race:1150`, `circuit:monza`.

`POST /api/revalidate` invalidates them. It needs `REVALIDATE_SECRET` (32+ characters) on the server and is disabled without it.
`scripts/revalidate.mjs` calls it with the same secret and `SITE_URL`.

## Shared script helpers (`scripts/lib`)

- `args.mjs`: `--flag` and `--key=value` parsing, year ranges, `requireEnv`.
- `http.mjs`: spaced requests, retries on 429/5xx with backoff and `Retry-After`, generic User-Agent (override with `SYNC_USER_AGENT`).
- `db.mjs`: pg pool, transactions, and `f1lab.sync_state` bookkeeping so long syncs can resume.
- `storage.mjs`: Arvan S3 adapter (`put`, `exists`, `publicUrl`). Credentials come from `ARVAN_*` and are never used by the website.
