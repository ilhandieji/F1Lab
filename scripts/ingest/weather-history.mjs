/**
 * Historical race-day weather for every F1DB race from the Open-Meteo archive (ERA5 reanalysis, CC BY 4.0).
 * Stored in f1lab.session_weather with source 'open-meteo' and session 'R'.
 * ERA5 is a ~25 km grid model, not a trackside station: good for "was it hot / wet", not for exact readings.
 *
 * Usage:
 *   node scripts/ingest/weather-history.mjs --dry-run --years=1950
 *   node scripts/ingest/weather-history.mjs            # all races not yet done
 */
import "dotenv/config";
import { fileURLToPath } from "node:url";
import { parseArgs, parseYears } from "../lib/args.mjs";
import { createPool, createSyncState } from "../lib/db.mjs";
import { createHttpClient } from "../lib/http.mjs";
import { raceStartHourUtc, summarizeRaceWindow } from "./weather-lib.mjs";

const API = "https://archive-api.open-meteo.com/v1/archive";
const HOURLY = "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code";
const args = parseArgs();
const http = createHttpClient({ minIntervalMs: 400, maxRetries: 6 });

async function main() {
  const years = parseYears(args.years);
  const pool = createPool();
  const sync = createSyncState(pool, "open-meteo");
  try {
    const { rows: races } = await pool.query(
      `SELECT r.id, r.year, r.round, to_char(r.date, 'YYYY-MM-DD') AS date, r.time, c.latitude, c.longitude
       FROM public.race r JOIN public.circuit c ON c.id = r.circuit_id
       WHERE r.date < now() - interval '6 days'
       ORDER BY r.year, r.round`,
    );
    let written = 0;
    for (const race of races) {
      if (years && !years.includes(race.year)) continue;
      const scope = `${race.year}/${race.round}`;
      if (!args.force && !args.dryRun && (await sync.isDone(scope))) continue;
      const startHour = raceStartHourUtc(race.time, race.longitude);
      const endDate = new Date(Date.parse(`${race.date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
      const params = new URLSearchParams({
        latitude: String(race.latitude),
        longitude: String(race.longitude),
        start_date: race.date,
        end_date: endDate,
        hourly: HOURLY,
        timezone: "GMT",
        wind_speed_unit: "kmh",
      });
      try {
        const data = await http.json(`${API}?${params}`);
        const summary = summarizeRaceWindow(data.hourly, race.date, startHour);
        if (!summary) throw new Error("no hourly data for the race window");
        if (args.dryRun) {
          console.log(`[dry-run] ${scope}`, summary);
          continue;
        }
        await pool.query(
          `INSERT INTO f1lab.session_weather (race_id, session, source, air_temp_c, humidity_pct, wind_speed_kmh,
             precipitation_mm, rainfall, weather_code)
           VALUES ($1, 'R', 'open-meteo', $2, $3, $4, $5, $6, $7)
           ON CONFLICT (race_id, session, source) DO UPDATE SET air_temp_c = EXCLUDED.air_temp_c,
             humidity_pct = EXCLUDED.humidity_pct, wind_speed_kmh = EXCLUDED.wind_speed_kmh,
             precipitation_mm = EXCLUDED.precipitation_mm, rainfall = EXCLUDED.rainfall, weather_code = EXCLUDED.weather_code`,
          [race.id, summary.air_temp_c, summary.humidity_pct, summary.wind_speed_kmh, summary.precipitation_mm,
            summary.rainfall, summary.weather_code],
        );
        await sync.done(scope, 1);
        written += 1;
        if (written % 50 === 0) console.log(`${written} races written (last ${scope})`);
      } catch (error) {
        console.error(`${scope}: ${error.message}`);
        if (!args.dryRun) await sync.failed(scope, error);
      }
    }
    console.log(`${args.dryRun ? "[dry-run] " : ""}Done. ${written} races written.`);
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
