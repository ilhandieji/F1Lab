# F1Lab agent setup

Verified from this workspace on 2026-10-18. Commands below were run here unless a line says otherwise.

## Runtime

- Package manager: `pnpm@12.11.2` (`package.json` `packageManager`, lockfile `packageManagerDependencies`, and `pnpm -v` on this machine).
- Node.js: Next.js 16.4.0 requires `>=20.9.0` (`node_modules/next/package.json` `engines`). This machine is Node `v24.18.0`. The repo has no `engines` field. `@types/node` is `^24.19.2`.
- Install dependencies with `pnpm install`. On this machine it reported "Already up to date".
- `pnpm-workspace.yaml` only sets `allowBuilds` for Prisma engines. It is not a multi-package workspace.

## Scripts

From `package.json`:

- `pnpm dev` — `next dev`
- `pnpm build` — `next build`
- `pnpm start` — `next start`
- `pnpm lint` — `eslint`

There is no test or typecheck script.

## Prisma Client

- Schema: `prisma/schema.prisma`
- Config: `prisma7.config.ts` (Prisma CLI 7.10.0 loaded this file during `pnpm exec prisma generate --help`)
- Generate with `pnpm exec prisma generate` or `pnpm exec prisma generate --config prisma7.config.ts`. This machine ran the first command and wrote Prisma Client 7.10.0 to `./generated/prisma`.
- Generator output is `generated/prisma`, which is gitignored. `src/lib/prisma.ts` imports `generated/prisma/client` and wraps it with `@prisma/adapter-pg`.
- A fresh checkout still needs that generate command.
- There is no `prisma/migrations` directory. Do not migrate or reset the database to recreate the dataset.

## Environment

`DATABASE_URL` is the only variable read by the app (`prisma7.config.ts`, `src/lib/prisma.ts`). A local `.env` exists and is gitignored. There is no `.env.example`. Do not commit the URL.

On this machine that URL reaches PostgreSQL database `f1lab` on localhost. A count query returned 77 `season` rows. Do not print the connection string.

The dataset is the F1DB PostgreSQL dump described in `README.md`. No import script is in `package.json`.

## What needs PostgreSQL

These paths query through `getSeasonRecords`: `pnpm dev` or `pnpm start` on `/grid/[year]`. Prisma commands that connect (`migrate`, `db`, `studio`) also need the database.

`pnpm dev` served `/`, `/grid/2026?tab=drivers`, `/grid/2026?tab=constructors`, and `/grid/1950` from this database. `/grid/1949` and `/grid/nope` rendered the "Season not found" title. The dev server was stopped after that check.

## What does not need a live query

Reading the repo, `pnpm lint`, and generating the client do not need a successful query. `pnpm lint` completed with no findings.

`pnpm build` completed on this machine: TypeScript finished, five static pages generated, and `/grid/[slug]` is a partial prerender. The build did not print a database error. A fresh build of a season page at runtime still needs PostgreSQL.

## Limits

- Production deploy is `.github/workflows/deploy.yml`: SSH to a VPS using GitHub secrets (`VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`, `VPS_HOST`, `VPS_USER`). Those secrets are not available locally.
- A fresh machine needs Node `>=20.9.0`, pnpm `12.11.2`, `pnpm install`, a `DATABASE_URL` pointing at the imported dataset, and `pnpm exec prisma generate`.
- The local `.env` points at PostgreSQL on localhost, database `f1lab`. That was confirmed with a count query, not by copying the URL into this file.
