/**
 * Import OpenF1 data (2023 onward) for each F1DB race weekend:
 *   - lap sectors and speed traps, merged into f1lab.lap_time (races, sprints, practice)
 *   - tyre stints        -> f1lab.stint
 *   - race control       -> f1lab.race_control
 *   - weather averages   -> f1lab.session_weather (source 'openf1')
 * OpenF1 is free for non-commercial use; requests are spaced to stay under its rate limit.
 *
 * Usage:
 *   node scripts/ingest/openf1-sessions.mjs --dry-run --years=2025
 *   node scripts/ingest/openf1-sessions.mjs --years=2023-2026
 *   node scripts/ingest/openf1-sessions.mjs --sessions=R,SR --force
 */
import "dotenv/config";
import { fileURLToPath } from "node:url";
import { parseArgs, parseYears } from "../lib/args.mjs";
import { createPool, createSyncState, withTransaction } from "../lib/db.mjs";
import { createHttpClient } from "../lib/http.mjs";
import { lapColumns, matchRace, sessionCode, summarizeWeather } from "./openf1-lib.mjs";

const API = "https://api.openf1.org/v1";
const FIRST_YEAR = 2023;
const LAP_SESSIONS = new Set(["R", "SR", "FP1", "FP2", "FP3"]);
const args = parseArgs();
const wanted = new Set(
  (typeof args.sessions === "string" ? args.sessions : "R,SR,Q,SQ,FP1,FP2,FP3").split(",").map((s) => s.trim()),
);
// ~28 requests per minute: below OpenF1's free-tier limit.
const http = createHttpClient({ minIntervalMs: 2150, maxRetries: 6 });
const get = (endpoint, params) => http.json(`${API}/${endpoint}?${new URLSearchParams(params)}`);

function driverMapper(entries, openf1Drivers) {
  const byNumber = new Map(entries.map((e) => [String(e.driver_number), e.driver_id]));
  const byAbbr = new Map(entries.map((e) => [e.abbreviation, e.driver_id]));
  const acronym = new Map(openf1Drivers.map((d) => [d.driver_number, d.name_acronym]));
  return (number) => byNumber.get(String(number)) ?? byAbbr.get(acronym.get(number)) ?? null;
}

async function importSession(pool, race, code, session, entries) {
  const key = session.session_key;
  const drivers = await get("drivers", { session_key: key });
  const toDriver = driverMapper(entries, drivers);
  const counts = { laps: 0, stints: 0, control: 0, weather: 0, unmatched: new Set() };

  const laps = LAP_SESSIONS.has(code) ? await get("laps", { session_key: key }) : [];
  const maxLap = code === "R" ? race.laps : code === "SR" ? race.sprint_race_laps : null;
  const stints = await get("stints", { session_key: key });
  const control = await get("race_control", { session_key: key });
  const weather = summarizeWeather(await get("weather", { session_key: key }));

  const lapRows = [];
  for (const lap of laps) {
    const driverId = toDriver(lap.driver_number);
    if (!driverId) {
      counts.unmatched.add(lap.driver_number);
      continue;
    }
    // OpenF1 can list a lap after the chequered flag; keep only laps of the classified distance.
    if (typeof lap.lap_number !== "number" || (maxLap && lap.lap_number > maxLap)) continue;
    lapRows.push({ driverId, ...lapColumns(lap) });
  }
  const stintRows = stints.flatMap((s) => {
    const driverId = toDriver(s.driver_number);
    return driverId ? [{ driverId, ...s }] : [];
  });

  counts.laps = lapRows.length;
  counts.stints = stintRows.length;
  counts.control = control.length;
  counts.weather = weather ? 1 : 0;
  if (args.dryRun) return counts;

  await withTransaction(pool, async (client) => {
    await client.query(
      `INSERT INTO f1lab.openf1_session (race_id, session, meeting_key, session_key) VALUES ($1, $2, $3, $4)
       ON CONFLICT (race_id, session) DO UPDATE SET meeting_key = EXCLUDED.meeting_key, session_key = EXCLUDED.session_key`,
      [race.id, code, session.meeting_key, key],
    );
    for (const row of lapRows) {
      // Jolpica rows keep their position; OpenF1 adds sectors and speed traps.
      await client.query(
        `INSERT INTO f1lab.lap_time (race_id, session, driver_id, lap, time_ms, sector1_ms, sector2_ms, sector3_ms,
           speed_i1, speed_i2, speed_st, is_pit_out_lap, source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'openf1')
         ON CONFLICT (race_id, session, driver_id, lap) DO UPDATE SET
           time_ms = COALESCE(f1lab.lap_time.time_ms, EXCLUDED.time_ms),
           sector1_ms = EXCLUDED.sector1_ms, sector2_ms = EXCLUDED.sector2_ms, sector3_ms = EXCLUDED.sector3_ms,
           speed_i1 = EXCLUDED.speed_i1, speed_i2 = EXCLUDED.speed_i2, speed_st = EXCLUDED.speed_st,
           is_pit_out_lap = EXCLUDED.is_pit_out_lap`,
        [race.id, code, row.driverId, row.lap, row.time_ms, row.sector1_ms, row.sector2_ms, row.sector3_ms,
          row.speed_i1, row.speed_i2, row.speed_st, row.is_pit_out_lap],
      );
    }
    await client.query("DELETE FROM f1lab.stint WHERE race_id = $1 AND session = $2", [race.id, code]);
    for (const s of stintRows) {
      await client.query(
        `INSERT INTO f1lab.stint (race_id, session, driver_id, stint, compound, lap_start, lap_end, tyre_age_at_start)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
        [race.id, code, s.driverId, s.stint_number, s.compound ?? null, s.lap_start ?? null, s.lap_end ?? null, s.tyre_age_at_start ?? null],
      );
    }
    await client.query("DELETE FROM f1lab.race_control WHERE race_id = $1 AND session = $2", [race.id, code]);
    control.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
    for (let i = 0; i < control.length; i += 1) {
      const m = control[i];
      await client.query(
        `INSERT INTO f1lab.race_control (race_id, session, seq, at, lap, category, flag, scope, driver_id, message)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [race.id, code, i + 1, m.date, m.lap_number ?? null, m.category ?? null, m.flag ?? null, m.scope ?? null,
          m.driver_number ? toDriver(m.driver_number) : null, String(m.message ?? "")],
      );
    }
    if (weather) {
      await client.query(
        `INSERT INTO f1lab.session_weather (race_id, session, source, air_temp_c, track_temp_c, humidity_pct, wind_speed_kmh, rainfall)
         VALUES ($1,$2,'openf1',$3,$4,$5,$6,$7)
         ON CONFLICT (race_id, session, source) DO UPDATE SET air_temp_c = EXCLUDED.air_temp_c,
           track_temp_c = EXCLUDED.track_temp_c, humidity_pct = EXCLUDED.humidity_pct,
           wind_speed_kmh = EXCLUDED.wind_speed_kmh, rainfall = EXCLUDED.rainfall`,
        [race.id, code, weather.air_temp_c, weather.track_temp_c, weather.humidity_pct, weather.wind_speed_kmh, weather.rainfall],
      );
    }
  });
  return counts;
}

async function main() {
  const years = parseYears(args.years) ?? [];
  const thisYear = new Date().getUTCFullYear();
  const targetYears = years.length ? years : Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
  const pool = createPool();
  const sync = createSyncState(pool, "openf1");
  try {
    const { rows: races } = await pool.query(
      "SELECT id, year, round, laps, sprint_race_laps, to_char(date, 'YYYY-MM-DD') AS date FROM public.race WHERE year >= $1",
      [FIRST_YEAR],
    );
    for (const year of targetYears) {
      const sessions = (await get("sessions", { year })).filter((s) => !s.is_cancelled);
      const byMeeting = Map.groupBy(sessions, (s) => s.meeting_key);
      for (const meetingSessions of byMeeting.values()) {
        const raceSession = meetingSessions.find((s) => sessionCode(s.session_name) === "R");
        if (!raceSession) continue; // testing
        const race = matchRace(races, year, raceSession.date_start);
        if (!race) {
          console.warn(`No F1DB race for ${year} ${raceSession.location} (${raceSession.date_start})`);
          continue;
        }
        if (Date.parse(raceSession.date_end) > Date.now()) continue; // not run yet
        const { rows: entries } = await pool.query(
          `SELECT DISTINCT rd.driver_number, rd.driver_id, d.abbreviation
           FROM public.race_data rd JOIN public.driver d ON d.id = rd.driver_id WHERE rd.race_id = $1`,
          [race.id],
        );
        for (const session of meetingSessions) {
          const code = sessionCode(session.session_name);
          if (!code || !wanted.has(code)) continue;
          const scope = `${year}/${race.round}/${code}`;
          if (!args.force && !args.dryRun && (await sync.isDone(scope))) continue;
          try {
            if (!args.dryRun) await sync.running(scope);
            const counts = await importSession(pool, race, code, session, entries);
            const unmatched = counts.unmatched.size ? ` unmatched #${[...counts.unmatched].join(",")}` : "";
            console.log(`${args.dryRun ? "[dry-run] " : ""}${scope}: ${counts.laps} laps, ${counts.stints} stints, ${counts.control} messages${unmatched}`);
            if (!args.dryRun) await sync.done(scope, counts.laps + counts.stints + counts.control);
          } catch (error) {
            console.error(`${scope} failed: ${error.message}`);
            if (!args.dryRun) await sync.failed(scope, error);
          }
        }
      }
    }
    if (!args.dryRun) {
      // Rows imported before the post-finish filter existed.
      const { rowCount } = await pool.query(
        `DELETE FROM f1lab.lap_time lt USING public.race r
         WHERE lt.race_id = r.id AND lt.source = 'openf1'
           AND ((lt.session = 'R' AND lt.lap > r.laps) OR (lt.session = 'SR' AND lt.lap > r.sprint_race_laps))`,
      );
      if (rowCount) console.log(`Removed ${rowCount} laps after the chequered flag.`);
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
