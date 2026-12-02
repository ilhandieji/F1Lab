/**
 * Export a curated, read-only copy of the database as Parquet for the client-side Playground (DuckDB-WASM).
 *
 * Output: public/playground-data/<version>/<table>.parquet + public/playground-data/manifest.json
 * (served by Next from /playground-data). Set NEXT_PUBLIC_DATA_BASE_URL to serve the files from object storage instead,
 * and pass --upload to copy them there (needs ARVAN_* and a CORS rule allowing GET from the site).
 *
 * Usage:
 *   node scripts/export-parquet.mjs
 *   node scripts/export-parquet.mjs --upload
 */
import "dotenv/config";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DuckDBInstance } from "@duckdb/node-api";
import { parseArgs, requireEnv } from "./lib/args.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outRoot = path.join(repoRoot, "public/playground-data");
const args = parseArgs();

/** Table name -> SQL run against the attached Postgres database `pg`. Keep columns friendly and flat. */
export const TABLES = {
  seasons: `SELECT year FROM pg.public.season ORDER BY year`,
  drivers: `SELECT d.id, d.name, d.first_name, d.last_name, d.full_name, d.abbreviation, d.permanent_number,
      d.gender, d.date_of_birth, d.date_of_death, d.place_of_birth, n.name AS nationality, n.alpha2_code AS nationality_code,
      d.total_championship_wins AS titles, d.total_race_entries AS entries, d.total_race_starts AS starts,
      d.total_race_wins AS wins, d.total_podiums AS podiums, d.total_pole_positions AS poles,
      d.total_fastest_laps AS fastest_laps, d.total_points::DOUBLE AS points, d.total_grand_slams AS grand_slams,
      d.total_driver_of_the_day AS driver_of_the_day
    FROM pg.public.driver d JOIN pg.public.country n ON n.id = d.nationality_country_id`,
  constructors: `SELECT c.id, c.name, c.full_name, k.name AS country, k.alpha2_code AS country_code,
      c.total_championship_wins AS titles, c.total_race_entries AS entries, c.total_race_starts AS starts,
      c.total_race_wins AS wins, c.total_1_and_2_finishes AS one_twos, c.total_podiums AS podiums,
      c.total_pole_positions AS poles, c.total_fastest_laps AS fastest_laps, c.total_points::DOUBLE AS points
    FROM pg.public."constructor" c JOIN pg.public.country k ON k.id = c.country_id`,
  circuits: `SELECT c.id, c.name, c.full_name, c.place_name, k.name AS country, k.alpha2_code AS country_code,
      c.type, c.direction, c.latitude::DOUBLE AS latitude, c.longitude::DOUBLE AS longitude, c.length::DOUBLE AS length_km,
      c.turns, c.total_races_held AS races_held
    FROM pg.public.circuit c JOIN pg.public.country k ON k.id = c.country_id`,
  races: `SELECT r.id AS race_id, r.year, r.round, r.date, r.time, g.short_name AS grand_prix, r.official_name,
      r.circuit_id, r.laps, r.distance::DOUBLE AS distance_km, r.qualifying_format,
      r.drivers_championship_decider, r.constructors_championship_decider
    FROM pg.public.race r JOIN pg.public.grand_prix g ON g.id = r.grand_prix_id`,
  results: `SELECT rd.race_id, r.year, r.round,
      CASE rd.type WHEN 'RACE_RESULT' THEN 'race' ELSE 'sprint' END AS session,
      rd.position_number AS position, rd.position_text, rd.position_display_order AS display_order,
      rd.driver_number AS car_number, rd.driver_id, rd.constructor_id, rd.engine_manufacturer_id, rd.tyre_manufacturer_id,
      rd.race_grid_position_number AS grid, rd.race_laps AS laps, rd.race_time_millis AS time_ms, rd.race_gap_millis AS gap_ms,
      rd.race_reason_retired AS retired, rd.race_points::DOUBLE AS points, rd.race_pole_position AS pole,
      rd.race_fastest_lap AS fastest_lap, rd.race_driver_of_the_day AS driver_of_the_day, rd.race_grand_slam AS grand_slam,
      rd.race_pit_stops AS pit_stops
    FROM pg.public.race_data rd JOIN pg.public.race r ON r.id = rd.race_id
    WHERE rd.type IN ('RACE_RESULT', 'SPRINT_RACE_RESULT')`,
  qualifying: `SELECT rd.race_id, r.year, r.round, rd.position_number AS position, rd.position_text, rd.driver_id, rd.constructor_id,
      rd.qualifying_time_millis AS best_ms, rd.qualifying_q1_millis AS q1_ms, rd.qualifying_q2_millis AS q2_ms,
      rd.qualifying_q3_millis AS q3_ms, rd.qualifying_laps AS laps
    FROM pg.public.race_data rd JOIN pg.public.race r ON r.id = rd.race_id WHERE rd.type = 'QUALIFYING_RESULT'`,
  pit_stops: `SELECT rd.race_id, r.year, r.round, rd.driver_id, rd.constructor_id, rd.pit_stop_stop AS stop,
      rd.pit_stop_lap AS lap, rd.pit_stop_time_millis AS time_ms
    FROM pg.public.race_data rd JOIN pg.public.race r ON r.id = rd.race_id WHERE rd.type = 'PIT_STOP'`,
  driver_standings: `SELECT year, position_number AS position, position_text, driver_id, points::DOUBLE AS points, championship_won
    FROM pg.public.season_driver_standing`,
  constructor_standings: `SELECT year, position_number AS position, position_text, constructor_id, engine_manufacturer_id,
      points::DOUBLE AS points, championship_won FROM pg.public.season_constructor_standing`,
  round_driver_standings: `SELECT s.race_id, r.year, r.round, s.position_number AS position, s.driver_id, s.points::DOUBLE AS points
    FROM pg.public.race_driver_standing s JOIN pg.public.race r ON r.id = s.race_id`,
  laps: `SELECT race_id, session, driver_id, lap, position, time_ms, sector1_ms, sector2_ms, sector3_ms,
      speed_i1, speed_i2, speed_st, is_pit_out_lap FROM pg.f1lab.lap_time`,
  stints: `SELECT race_id, session, driver_id, stint, compound, lap_start, lap_end, tyre_age_at_start FROM pg.f1lab.stint`,
  weather: `SELECT race_id, session, source, air_temp_c::DOUBLE AS air_temp_c, track_temp_c::DOUBLE AS track_temp_c,
      humidity_pct::DOUBLE AS humidity_pct, wind_speed_kmh::DOUBLE AS wind_speed_kmh,
      precipitation_mm::DOUBLE AS precipitation_mm, rainfall, weather_code FROM pg.f1lab.session_weather`,
  race_control: `SELECT race_id, session, seq, "at" AS at_time, lap, category, flag, scope, driver_id, message FROM pg.f1lab.race_control`,
  openf1_sessions: `SELECT race_id, session, meeting_key, session_key FROM pg.f1lab.openf1_session`,
};

function libpqConnection(url) {
  const u = new URL(url);
  const parts = {
    host: decodeURIComponent(u.hostname),
    port: u.port || "5432",
    dbname: decodeURIComponent(u.pathname.slice(1)),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
  };
  return Object.entries(parts)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}='${v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`)
    .join(" ");
}

async function main() {
  const version = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const outDir = path.join(outRoot, version);
  await rm(outRoot, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const instance = await DuckDBInstance.create(":memory:");
  const db = await instance.connect();
  await db.run("INSTALL postgres; LOAD postgres;");
  await db.run(`ATTACH '${libpqConnection(requireEnv("DATABASE_URL")).replace(/'/g, "''")}' AS pg (TYPE postgres, READ_ONLY)`);

  const tables = [];
  for (const [name, sql] of Object.entries(TABLES)) {
    const file = path.join(outDir, `${name}.parquet`);
    await db.run(`COPY (${sql}) TO '${file.replace(/'/g, "''")}' (FORMAT parquet, COMPRESSION zstd, ROW_GROUP_SIZE 100000)`);
    const reader = await db.runAndReadAll(`SELECT count(*)::INTEGER AS n FROM read_parquet('${file.replace(/'/g, "''")}')`);
    const rows = reader.getRowObjects()[0].n;
    const schema = (await db.runAndReadAll(`DESCRIBE SELECT * FROM read_parquet('${file.replace(/'/g, "''")}')`)).getRowObjects();
    const bytes = (await stat(file)).size;
    tables.push({
      name,
      file: `${version}/${name}.parquet`,
      rows,
      bytes,
      columns: schema.map((c) => ({ name: c.column_name, type: c.column_type })),
    });
    console.log(`${name.padEnd(24)} ${String(rows).padStart(8)} rows  ${(bytes / 1024).toFixed(0).padStart(6)} KB`);
  }
  db.closeSync();

  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: requireEnv("DATABASE_URL") });
  await client.connect();
  const release = (await client.query("SELECT message FROM f1lab.sync_state WHERE source = 'f1db' AND scope = 'release'")).rows[0]?.message ?? null;
  await client.end();

  const manifest = { version, generatedAt: new Date().toISOString(), f1dbRelease: release, tables };
  await writeFile(path.join(outRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  const total = tables.reduce((sum, t) => sum + t.bytes, 0);
  console.log(`Wrote ${tables.length} tables (${(total / 1048576).toFixed(1)} MB) to ${path.relative(repoRoot, outDir)}`);

  if (args.upload) {
    const { createArvanStorage } = await import("./lib/storage.mjs");
    const storage = createArvanStorage();
    for (const name of await readdir(outDir)) {
      await storage.put({
        key: `playground-data/${version}/${name}`,
        body: await readFile(path.join(outDir, name)),
        contentType: "application/vnd.apache.parquet",
        cacheControl: "public, max-age=31536000, immutable",
      });
    }
    await storage.put({
      key: "playground-data/manifest.json",
      body: await readFile(path.join(outRoot, "manifest.json")),
      contentType: "application/json",
      cacheControl: "public, max-age=300",
    });
    console.log("Uploaded to object storage under playground-data/.");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
