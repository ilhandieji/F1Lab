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

## Extra data (`f1lab` schema)

Apply `prisma/manual/f1lab_data.sql` once (after `f1lab_schema.sql`). Then run the importers. Each one supports `--dry-run`,
records progress in `f1lab.sync_state`, and skips work already done unless `--force` is given.

| Command | Fills | Source and licence | Coverage |
|---|---|---|---|
| `pnpm ingest:laps` | `lap_time` (position and lap time per driver per lap; also practice / qualifying / sprint laps) | Jolpica F1 database dump, CC BY-NC-SA 4.0 | races 1996 onward |
| `pnpm ingest:openf1` | `lap_time` sectors and speed traps, `stint`, `race_control`, `session_weather`, `openf1_session` | OpenF1 API, non-commercial use | 2023 onward |
| `pnpm ingest:weather` | `session_weather` (source `open-meteo`) | Open-Meteo archive, ERA5 reanalysis, CC BY 4.0 | every race since 1950 |
| `pnpm ingest:circuits` | `circuit_geometry` (track outline GeoJSON) | bacinger/f1-circuits, MIT | 40 modern circuits |
| `pnpm ingest:wiki` | `entity_wiki` (Wikidata QID, en/fa Wikipedia titles and lead summaries) | Wikipedia (CC BY-SA 4.0), Wikidata (CC0) | drivers, constructors, circuits |
| `pnpm ingest:validate` | `reports/ingest-validation.csv` | cross-checks against F1DB | |

Notes:

- The OpenF1 importer waits about 2 seconds between requests to stay under the free rate limit, so a full 2023–2026 run takes a few hours. It resumes where it stopped.
- ERA5 weather is a ~25 km grid estimate for the race hours. Races with a trackside OpenF1 reading show that instead.
- Matching overrides live in `data/overrides/` (`circuit-geometry.json`, `wiki.json`).
- Set `SYNC_USER_AGENT` to a User-Agent with contact details; Wikimedia asks API clients to identify themselves.
- After an import, clear cached pages: `pnpm revalidate laps weather wiki`.
- `validate` flags known edge cases too: winners with an extra lap in the source, and races where the last-lap leader was later penalised.
