/**
 * Cross-checks ingested data against F1DB and writes a CSV of anything that disagrees.
 *
 * Usage: node scripts/ingest/validate.mjs [--out=reports/ingest-validation.csv]
 */
import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "../lib/args.mjs";
import { createPool } from "../lib/db.mjs";

const args = parseArgs();
const out = path.resolve(typeof args.out === "string" ? args.out : "reports/ingest-validation.csv");

const CHECKS = [
  {
    name: "winner-lap-count",
    description: "Laps recorded for the winner differ from race.laps",
    sql: `SELECT r.year, r.round, rd.driver_id, r.laps AS expected, count(lt.lap) AS actual
          FROM public.race r
          JOIN public.race_data rd ON rd.race_id = r.id AND rd.type = 'RACE_RESULT' AND rd.position_number = 1
          JOIN f1lab.lap_time lt ON lt.race_id = r.id AND lt.session = 'R' AND lt.driver_id = rd.driver_id
          GROUP BY r.year, r.round, rd.driver_id, r.laps HAVING count(lt.lap) <> r.laps`,
  },
  {
    name: "last-lap-leader",
    description: "Leader on the final lap is not the classified winner (penalties and DSQs are legitimate)",
    sql: `SELECT r.year, r.round, lt.driver_id AS last_lap_leader, rd.position_text AS classified
          FROM public.race r
          JOIN f1lab.lap_time lt ON lt.race_id = r.id AND lt.session = 'R' AND lt.lap = r.laps AND lt.position = 1
          JOIN public.race_data rd ON rd.race_id = r.id AND rd.type = 'RACE_RESULT' AND rd.driver_id = lt.driver_id
          WHERE rd.position_number IS DISTINCT FROM 1`,
  },
  {
    name: "races-without-laps",
    description: "Races since 1996 with no lap data",
    sql: `SELECT r.year, r.round FROM public.race r
          WHERE r.year >= 1996 AND r.date < now() - interval '14 days'
            AND NOT EXISTS (SELECT 1 FROM f1lab.lap_time lt WHERE lt.race_id = r.id AND lt.session = 'R')`,
  },
  {
    name: "races-without-weather",
    description: "Past races with no weather row",
    sql: `SELECT r.year, r.round FROM public.race r
          WHERE r.date < now() - interval '7 days'
            AND NOT EXISTS (SELECT 1 FROM f1lab.session_weather w WHERE w.race_id = r.id)`,
  },
  {
    name: "orphan-lap-drivers",
    description: "lap_time rows whose driver is not in F1DB",
    sql: `SELECT DISTINCT lt.driver_id FROM f1lab.lap_time lt LEFT JOIN public.driver d ON d.id = lt.driver_id WHERE d.id IS NULL`,
  },
];

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const pool = createPool();
try {
  const lines = ["check,detail"];
  for (const check of CHECKS) {
    const { rows } = await pool.query(check.sql);
    console.log(`${rows.length === 0 ? "ok  " : "WARN"} ${check.name}: ${rows.length} (${check.description})`);
    for (const row of rows) lines.push(`${check.name},${csvCell(JSON.stringify(row))}`);
  }
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, `${lines.join("\n")}\n`);
  console.log(`Report: ${out}`);
} finally {
  await pool.end();
}
