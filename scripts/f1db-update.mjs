/**
 * Import the latest F1DB PostgreSQL release into the "public" schema.
 *
 * The F1DB dump drops and recreates its own tables. F1Lab data in the "f1lab"
 * schema is not touched. driver_portrait (in public) keeps its rows; its foreign
 * key to driver is dropped for the import and added back afterwards. Everything
 * runs in ONE transaction: if any step fails, the database is left as it was.
 *
 * Usage:
 *   node scripts/f1db-update.mjs --dry-run            # show what would happen
 *   node scripts/f1db-update.mjs                      # import latest release locally
 *   node scripts/f1db-update.mjs --tag=v2026.22.0     # a specific release
 *   node scripts/f1db-update.mjs --force              # re-import the same release
 *   node scripts/f1db-update.mjs --tag=v2026.22.0 --sha256=<hex>
 *                                                    # pin the archive checksum (otherwise GitHub's
 *                                                    # published asset digest is required)
 *   node scripts/f1db-update.mjs --production --yes-production
 *                                                    # uses PRODUCTION_DATABASE_URL
 *
 * Needs `psql` and `tar` on PATH. Afterwards run: node scripts/revalidate.mjs f1db
 *
 * Run it with a database role that owns the F1DB tables but is not a superuser, so COPY ... PROGRAM,
 * CREATE FUNCTION and similar statements fail in the database even if the safety check missed them.
 */
import "dotenv/config";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, requireEnv } from "./lib/args.mjs";
import { createPool, createSyncState } from "./lib/db.mjs";
import { createHttpClient } from "./lib/http.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RELEASES_API = "https://api.github.com/repos/f1db/f1db/releases";
const ASSET_NAME = "f1db-sql-postgresql.tgz";
const SQL_IN_ARCHIVE = "package/data/f1db-sql-postgresql.sql";
/** Re-applied after the import when present; f1lab views may depend on F1DB tables. */
const F1LAB_VIEWS_SQL = path.join(repoRoot, "prisma/manual/f1lab_views.sql");

const args = parseArgs();

function databaseUrl() {
  if (!args.production) return requireEnv("DATABASE_URL");
  if (!args.yesProduction) throw new Error("--production also needs --yes-production");
  return requireEnv("PRODUCTION_DATABASE_URL");
}

/** psql reads credentials from PG* variables so they never appear in the process list. */
function pgEnv(url) {
  const u = new URL(url);
  const env = {
    PGHOST: decodeURIComponent(u.hostname),
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: decodeURIComponent(u.pathname.replace(/^\//, "")),
  };
  const sslmode = u.searchParams.get("sslmode");
  if (sslmode) env.PGSSLMODE = sslmode;
  return env;
}

function run(command, commandArgs, { env, cwd } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { cwd, env: { ...process.env, ...env }, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} exited with code ${code}`)),
    );
  });
}

async function findRelease(http) {
  const url = args.tag ? `${RELEASES_API}/tags/${encodeURIComponent(args.tag)}` : `${RELEASES_API}/latest`;
  const release = await http.json(url);
  const asset = release.assets?.find((a) => a.name === ASSET_NAME);
  if (!asset) throw new Error(`Release ${release.tag_name} has no ${ASSET_NAME}`);
  return { tag: release.tag_name, publishedAt: release.published_at, asset };
}

/**
 * Removes string literals and comments so keywords inside inserted values (driver names, notes)
 * are not mistaken for statements. Dollar-quoted bodies are left in place on purpose: the
 * F1DB dump has none, and checkDumpSafety rejects them.
 */
export function stripLiteralsAndComments(sql) {
  return sql
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/--[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
}

const FORBIDDEN_STATEMENT =
  /^(ALTER\s+(ROLE|USER|SYSTEM|DATABASE|SCHEMA|EXTENSION|FUNCTION)|CREATE\s+(OR\s+REPLACE\s+)?(ROLE|USER|EXTENSION|FUNCTION|PROCEDURE|SCHEMA|TRIGGER|RULE|EVENT|SERVER|LANGUAGE)|DROP\s+(SCHEMA|DATABASE|ROLE|USER|EXTENSION|FUNCTION)|COPY\b[\s\S]*\bPROGRAM\b|GRANT\b|REVOKE\b|DO\b|CALL\b|SECURITY\s+LABEL|LOAD\b|RESET\s+ROLE|SET\s+(SESSION\s+)?(ROLE|SESSION\s+AUTHORIZATION))/i;

/**
 * The dump should only drop/create F1DB tables, views and indexes and insert rows.
 * Every statement (not only those at the start of a line) is checked after literals are removed.
 * psql meta-commands are rejected anywhere: psql runs a backslash command even mid-line.
 */
export function checkDumpSafety(sql) {
  const problems = [];
  const code = stripLiteralsAndComments(sql);
  code.split("\n").forEach((line, index) => {
    if (line.includes("\\")) problems.push(`line ${index + 1}: psql meta-command`);
  });
  if (code.includes("$$") || /\$[A-Za-z_][A-Za-z0-9_]*\$/.test(code)) problems.push("dollar-quoted body");
  // Meta-command lines are already reported; leave them out so the statement after them is checked.
  const statements = code
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("\\"))
    .join("\n");
  for (const raw of statements.split(";")) {
    const statement = raw.trim().replace(/\s+/g, " ");
    if (!statement) continue;
    if (FORBIDDEN_STATEMENT.test(statement) || /\bf1lab\./i.test(statement)) {
      problems.push(`forbidden statement: ${statement.slice(0, 120)}`);
    }
  }
  const counts = {};
  for (const m of sql.matchAll(/^(DROP VIEW|DROP TABLE|CREATE TABLE|CREATE VIEW|CREATE INDEX|INSERT INTO)\b/gm)) {
    counts[m[1]] = (counts[m[1]] ?? 0) + 1;
  }
  return { problems, counts };
}

const DOWNLOAD_HOSTS = new Set(["github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"]);

/** The asset URL comes from the GitHub API response; only follow it to GitHub's own hosts. */
export function assertGithubDownloadUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || !DOWNLOAD_HOSTS.has(url.hostname)) {
    throw new Error(`Refusing to download the dump from ${url.origin}`);
  }
  return url.href;
}

/**
 * Verifies the archive against --sha256 when given, otherwise against the digest GitHub
 * publishes for the asset. Fails closed when neither is available.
 */
function verifyArchive(bytes, asset) {
  const actual = createHash("sha256").update(bytes).digest("hex");
  const expected = (args.sha256 ?? asset.digest?.replace(/^sha256:/, "") ?? "").toLowerCase();
  console.log(`SHA-256:   ${actual}`);
  if (!expected) throw new Error("No checksum to verify against. Pass --sha256=<hex> from the release page.");
  if (actual !== expected) throw new Error(`Checksum mismatch: expected ${expected}`);
}

const PRE_SQL = `
-- f1lab views may select from F1DB tables; drop them so the dump can drop its tables.
DO $$
DECLARE v record;
BEGIN
  FOR v IN SELECT table_name FROM information_schema.views WHERE table_schema = 'f1lab' LOOP
    EXECUTE format('DROP VIEW IF EXISTS f1lab.%I CASCADE', v.table_name);
  END LOOP;
END $$;
ALTER TABLE IF EXISTS public.driver_portrait DROP CONSTRAINT IF EXISTS driver_portrait_driver_id_fkey;
SET search_path = public;
`;

const POST_SQL = `
DO $$
DECLARE orphans text;
BEGIN
  IF to_regclass('public.driver_portrait') IS NOT NULL THEN
    SELECT string_agg(DISTINCT p.driver_id, ', ') INTO orphans
    FROM public.driver_portrait p
    LEFT JOIN public.driver d ON d.id = p.driver_id
    WHERE d.id IS NULL;
    IF orphans IS NOT NULL THEN
      RAISE EXCEPTION 'driver_portrait rows point at drivers missing from this F1DB release: %. Nothing was changed.', orphans;
    END IF;
    ALTER TABLE public.driver_portrait
      ADD CONSTRAINT driver_portrait_driver_id_fkey
      FOREIGN KEY (driver_id) REFERENCES public.driver (id) ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;
END $$;
`;

async function main() {
  const http = createHttpClient({ minIntervalMs: 0, maxRetries: 3, timeoutMs: 120_000 });
  const url = databaseUrl();
  const pool = createPool(url);
  const sync = createSyncState(pool, "f1db");
  let workDir;

  try {
    const release = await findRelease(http);
    const { rows } = await pool.query(
      "SELECT message FROM f1lab.sync_state WHERE source = 'f1db' AND scope = 'release'",
    );
    const current = rows[0]?.message ?? "unknown";
    console.log(`Target: ${args.production ? "PRODUCTION" : "local"} database`);
    console.log(`Installed: ${current}`);
    console.log(`Release:   ${release.tag} (${release.publishedAt}), ${release.asset.size} bytes`);

    if (current === release.tag && !args.force) {
      console.log("Already up to date. Use --force to re-import.");
      return;
    }

    workDir = await mkdtemp(path.join(tmpdir(), "f1db-"));
    const archive = path.join(workDir, ASSET_NAME);
    const bytes = await http.buffer(assertGithubDownloadUrl(release.asset.browser_download_url));
    verifyArchive(bytes, release.asset);
    await writeFile(archive, bytes);
    await run("tar", ["-xzf", archive, "-C", workDir, SQL_IN_ARCHIVE]);
    const sqlPath = path.join(workDir, SQL_IN_ARCHIVE);

    const { problems, counts } = checkDumpSafety(await readFile(sqlPath, "utf8"));
    console.log("Statements:", counts);
    if (problems.length > 0) {
      throw new Error(`Dump failed the safety check:\n${problems.slice(0, 20).join("\n")}`);
    }
    if (!counts["CREATE TABLE"] || !counts["INSERT INTO"]) throw new Error("Dump has no tables or rows");

    if (args.dryRun) {
      console.log("[dry-run] Would import in one transaction and re-add the driver_portrait foreign key.");
      return;
    }

    const prePath = path.join(workDir, "pre.sql");
    const postPath = path.join(workDir, "post.sql");
    await writeFile(prePath, PRE_SQL);
    await writeFile(postPath, POST_SQL);
    const files = [prePath, sqlPath, postPath];
    const viewsExist = await readdir(path.dirname(F1LAB_VIEWS_SQL)).then((names) =>
      names.includes(path.basename(F1LAB_VIEWS_SQL)),
    );
    if (viewsExist) files.push(F1LAB_VIEWS_SQL);

    await sync.running("release");
    console.log("Importing (single transaction)...");
    await run(
      "psql",
      ["--quiet", "--no-psqlrc", "--single-transaction", "-v", "ON_ERROR_STOP=1", ...files.flatMap((f) => ["-f", f])],
      { env: pgEnv(url) },
    );
    const { rows: [{ count }] } = await pool.query("SELECT count(*)::int AS count FROM public.race");
    await sync.done("release", count, release.tag);
    console.log(`Done. ${release.tag} imported (${count} races). Next: node scripts/revalidate.mjs f1db`);
  } catch (error) {
    // The transaction rolled back, so the previously installed release is still in place.
    await sync.failed("release-attempt", error).catch(() => {});
    throw error;
  } finally {
    await pool.end();
    if (workDir) await rm(workDir, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
