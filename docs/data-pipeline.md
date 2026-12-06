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
The archive is checked against the SHA-256 digest GitHub publishes for the asset, or against `--sha256=<hex>` when given; the import refuses to run without one. Run it with a database role that is not a superuser.
The installed release tag is stored in `f1lab.sync_state` (`source = 'f1db'`, `scope = 'release'`).

## Cache invalidation

Cached query functions in `src/server/queries/` tag their results (`src/lib/cache/tags.ts`): `f1db`, `portraits`, `media`, `laps`, `weather`, `wiki`,
plus entity tags such as `driver:max-verstappen`, `constructor:ferrari`, `season:2026`, `race:1150`, `circuit:monza`, `engine:honda`, `tyre:pirelli`.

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

## Licensed images (`f1lab.media_asset`)

Apply `prisma/manual/f1lab_media.sql` once. Then:

```bash
pnpm media:fetch -- --dry-run   # what would be collected
pnpm media:fetch                # record Commons images (served from Commons thumbnails)
pnpm media:fetch -- --upload    # also mirror 320/960 px WebP copies to object storage (ARVAN_*)
pnpm media:audit                # reports/image-audit.csv: missing, broken and unlicensed images
```

- Needs `pnpm ingest:wiki` first: images come from the Wikidata items linked there (P18 image, P154 logo, P15 route map).
- Only files whose Commons licence is CC0, public domain, CC BY or CC BY-SA are kept. NC / ND / fair-use files are skipped.
- Every row stores author, licence and the Commons page; the site shows that credit under the image and lists all of them on `/credits`.
- Nothing is deleted or replaced. Existing `driver_portrait` uploads and `public/assets` logos stay.
  A Commons image is *preferred* only when the entity has no existing image of that kind. Pass `--prefer-licensed`
  to prefer licensed images everywhere, or pin one file in `data/overrides/media.json`: `{ "driver:max-verstappen:portrait": "File:Name.jpg" }`.
- Portrait order on the site: preferred licensed image for the season, uploaded portrait for the season, then the same for `default`,
  then any licensed image, then the initials placeholder.
- Preferred licensed team logos are written to `src/lib/media/licensed-team-logos.json` and used when no local logo exists.
- Uploaded portraits and local team logos have no licence record. The audit marks them "unverified licence".

## Playground data (client-side)

The `/playground` page runs DuckDB-WASM in the browser. The server only serves static files:

- `public/duckdb/` – DuckDB-WASM bundles, copied from `node_modules` by `scripts/copy-duckdb-wasm.mjs` (runs before `dev` and `build`).
- `public/playground-data/` – Parquet export of the database plus `manifest.json`, written by `pnpm playground:export` (~5 MB).

Both folders are generated and gitignored. On the VPS run `pnpm playground:export` before `pnpm build` after every data update.
To serve the Parquet files from object storage instead, run `pnpm playground:export -- --upload`, set `NEXT_PUBLIC_DATA_BASE_URL`
to the bucket origin before building, and add a CORS rule on the bucket that allows `GET` and `HEAD` (with the `Range` header)
from the site's origin.

The telemetry tab calls the OpenF1 API directly from the browser (it allows cross-origin requests); nothing is stored for it.
Serve `.wasm` with compression (gzip/brotli) in nginx: the files shrink from ~35 MB to ~8 MB.

## Cinematic stills

`pnpm media:stills` downloads the hand-picked Commons photographs used as page backdrops (landing hero, decade reel,
page heroes) into `public/cinema/` as WebP at 1280 and 2560 px, and writes `src/lib/cinema/stills.generated.json`
with author, licence and source page. The list lives at the top of `scripts/media/fetch-cinema-stills.mjs`.
Every still shows its credit in the corner of the frame and is listed on `/credits`.

## UI checks

`pnpm test:e2e -- --base=http://localhost:3000` drives headless Chrome (`playwright-core`, using the system
Google Chrome at `/usr/bin/google-chrome`; pass `--chrome=` for another path) against a running site. It loads every
route type in English and Persian and fails on HTTP errors or console errors, checks phones for horizontal overflow,
opens and closes the image lightbox (Escape, click outside, click on the picture) and the scroll lock, checks that
navigation lands at the top of the next page, that driver pages show their own team's car, that avatars request small
optimised images, that content is visible with reduced motion, and that keyboard focus is visible.
`--shots=dir` also saves a screenshot of every page.
