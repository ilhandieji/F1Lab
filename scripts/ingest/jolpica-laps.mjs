/**
 * Import lap-by-lap timing from the Jolpica F1 database dump (CC BY-NC-SA 4.0) into f1lab.lap_time.
 * Covers race laps from 1996 and practice / qualifying / sprint laps where Jolpica has them.
 *
 * Usage:
 *   node scripts/ingest/jolpica-laps.mjs --dry-run
 *   node scripts/ingest/jolpica-laps.mjs                 # all years, skips races already done
 *   node scripts/ingest/jolpica-laps.mjs --years=2024-2026 --force
 *   node scripts/ingest/jolpica-laps.mjs --zip=/path/to/jolpica-f1-csv.zip
 *
 * Races are matched to F1DB by (year, round) and checked against the race date.
 * Drivers are matched by car number in that race's F1DB entries, then by name.
 */
import "dotenv/config";
import { fileURLToPath } from "node:url";
import { parseArgs, parseYears } from "../lib/args.mjs";
import { durationToMs } from "../lib/csv.mjs";
import { createPool, createSyncState, withTransaction } from "../lib/db.mjs";
import { nameKey, openJolpicaDump } from "../lib/jolpica-dump.mjs";

const SOURCE = "jolpica";
const SESSIONS = new Set(["R", "SR", "FP1", "FP2", "FP3", "Q1", "Q2", "Q3", "SQ1", "SQ2", "SQ3"]);
const DAY_MS = 86_400_000;

const args = parseArgs();

async function loadDump(dump) {
  const [seasons, rounds, sessions, roundEntries, teamDrivers, drivers] = await Promise.all([
    dump.table("season"),
    dump.table("round"),
    dump.table("session"),
    dump.table("roundentry"),
    dump.table("teamdriver"),
    dump.table("driver"),
  ]);
  const sessionEntries = await dump.table("sessionentry");

  /** key `${sessionId}` -> Map(sessionEntryId -> lap rows) */
  const lapsBySession = new Map();
  for await (const lap of dump.rows("lap")) {
    if (!lap.number || lap.is_deleted === "t") continue;
    const entry = sessionEntries.get(lap.session_entry_id);
    if (!entry) continue;
    let bySession = lapsBySession.get(entry.session_id);
    if (!bySession) lapsBySession.set(entry.session_id, (bySession = []));
    bySession.push({ entry, lap });
  }
  return { seasons, rounds, sessions, roundEntries, teamDrivers, drivers, lapsBySession };
}

async function main() {
  const years = parseYears(args.years);
  const pool = createPool();
  const sync = createSyncState(pool, "jolpica-laps");
  const jolpica = await openJolpicaDump(typeof args.zip === "string" ? args.zip : null);
  try {
    const dump = await loadDump(jolpica);
    console.log(`Sessions with laps: ${dump.lapsBySession.size}`);

    const { rows: races } = await pool.query("SELECT id, year, round, to_char(date, 'YYYY-MM-DD') AS date FROM public.race");
    const raceByKey = new Map(races.map((r) => [`${r.year}/${r.round}`, r]));
    const { rows: entries } = await pool.query(
      `SELECT DISTINCT rd.race_id, rd.driver_number, rd.driver_id, d.first_name, d.last_name
       FROM public.race_data rd JOIN public.driver d ON d.id = rd.driver_id`,
    );
    const entriesByRace = Map.groupBy(entries, (e) => e.race_id);

    // Group Jolpica sessions by round.
    const sessionsByRound = new Map();
    for (const [sessionId, rows] of dump.lapsBySession) {
      const session = dump.sessions.get(sessionId);
      if (!session || !SESSIONS.has(session.type)) continue;
      const list = sessionsByRound.get(session.round_id) ?? [];
      list.push({ session, rows });
      sessionsByRound.set(session.round_id, list);
    }

    const report = { races: 0, rows: 0, skipped: [], unmatchedDrivers: new Map() };
    const roundIds = [...sessionsByRound.keys()].sort((a, b) => Number(a) - Number(b));
    for (const roundId of roundIds) {
      const round = dump.rounds.get(roundId);
      const year = Number(dump.seasons.get(round.season_id)?.year);
      if (years && !years.includes(year)) continue;
      const scope = `${year}/${round.number}`;
      const race = raceByKey.get(scope);
      // Night races can sit on different calendar days in the two sources.
      if (!race || Math.abs(Date.parse(race.date) - Date.parse(round.date)) > DAY_MS) {
        report.skipped.push(`${scope} ${round.name}: no F1DB race with date ${round.date}`);
        continue;
      }
      if (!args.force && !args.dryRun && (await sync.isDone(scope))) continue;

      const raceEntries = entriesByRace.get(race.id) ?? [];
      const byNumber = new Map(raceEntries.map((e) => [String(e.driver_number), e.driver_id]));
      const byName = new Map(raceEntries.map((e) => [nameKey(`${e.first_name}${e.last_name}`), e.driver_id]));
      const bySurname = new Map(raceEntries.map((e) => [nameKey(e.last_name), e.driver_id]));

      const rows = [];
      for (const { session, rows: laps } of sessionsByRound.get(roundId)) {
        for (const { entry, lap } of laps) {
          const roundEntry = dump.roundEntries.get(entry.round_entry_id);
          const teamDriver = roundEntry ? dump.teamDrivers.get(roundEntry.team_driver_id) : null;
          const driver = teamDriver ? dump.drivers.get(teamDriver.driver_id) : null;
          const driverId =
            byName.get(nameKey(`${driver?.forename ?? ""}${driver?.surname ?? ""}`)) ??
            byNumber.get(roundEntry?.car_number ?? "") ??
            bySurname.get(nameKey(driver?.surname ?? ""));
          if (!driverId) {
            const key = `${scope} ${driver?.reference ?? "?"} #${roundEntry?.car_number ?? "?"}`;
            report.unmatchedDrivers.set(key, (report.unmatchedDrivers.get(key) ?? 0) + 1);
            continue;
          }
          rows.push([race.id, session.type, driverId, Number(lap.number), lap.position ? Number(lap.position) : null, durationToMs(lap.time)]);
        }
      }

      report.races += 1;
      report.rows += rows.length;
      if (args.dryRun) continue;
      await sync.running(scope);
      try {
        await withTransaction(pool, async (client) => {
          await client.query("DELETE FROM f1lab.lap_time WHERE race_id = $1 AND source = $2", [race.id, SOURCE]);
          for (let i = 0; i < rows.length; i += 5000) {
            const chunk = rows.slice(i, i + 5000);
            const cols = [0, 1, 2, 3, 4, 5].map((c) => chunk.map((r) => r[c]));
            // Keep richer OpenF1 rows if they were imported first.
            await client.query(
              `INSERT INTO f1lab.lap_time (race_id, session, driver_id, lap, position, time_ms, source)
               SELECT *, $7 FROM unnest($1::int[], $2::text[], $3::text[], $4::int[], $5::int[], $6::int[])
               ON CONFLICT (race_id, session, driver_id, lap) DO NOTHING`,
              [...cols, SOURCE],
            );
          }
        });
        await sync.done(scope, rows.length);
      } catch (error) {
        await sync.failed(scope, error);
        throw error;
      }
    }

    console.log(`${args.dryRun ? "[dry-run] " : ""}Races: ${report.races}, lap rows: ${report.rows}`);
    if (report.skipped.length) console.log(`Skipped rounds (${report.skipped.length}):\n  ${report.skipped.slice(0, 20).join("\n  ")}`);
    if (report.unmatchedDrivers.size) {
      console.log(`Unmatched drivers (${report.unmatchedDrivers.size}):`);
      for (const [key, count] of [...report.unmatchedDrivers].slice(0, 30)) console.log(`  ${key}: ${count} laps`);
    }
  } finally {
    await pool.end();
    await jolpica.cleanup();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
