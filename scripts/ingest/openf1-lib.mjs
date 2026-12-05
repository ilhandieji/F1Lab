/** Pure helpers for the OpenF1 importer (kept separate so tests need no network or DB). */

const SESSION_CODES = new Map([
  ["practice 1", "FP1"],
  ["practice 2", "FP2"],
  ["practice 3", "FP3"],
  ["qualifying", "Q"],
  ["sprint qualifying", "SQ"],
  ["sprint shootout", "SQ"],
  ["sprint", "SR"],
  ["race", "R"],
]);

/** OpenF1 session_name to F1Lab session code; null for testing days and unknown names. */
export function sessionCode(sessionName) {
  return SESSION_CODES.get(String(sessionName ?? "").trim().toLowerCase()) ?? null;
}

const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const round1 = (value) => (value === null ? null : Math.round(value * 10) / 10);
const numbers = (rows, key) => rows.map((row) => row[key]).filter((v) => typeof v === "number" && Number.isFinite(v));

/** Session averages from OpenF1 /weather samples (wind m/s converted to km/h). */
export function summarizeWeather(rows) {
  if (!rows.length) return null;
  const wind = mean(numbers(rows, "wind_speed"));
  return {
    air_temp_c: round1(mean(numbers(rows, "air_temperature"))),
    track_temp_c: round1(mean(numbers(rows, "track_temperature"))),
    humidity_pct: round1(mean(numbers(rows, "humidity"))),
    wind_speed_kmh: wind === null ? null : round1(wind * 3.6),
    rainfall: rows.some((row) => Number(row.rainfall) > 0),
  };
}

const secondsToMs = (value) => (typeof value === "number" && Number.isFinite(value) ? Math.round(value * 1000) : null);
const speed = (value) => (typeof value === "number" && Number.isFinite(value) ? Math.round(value) : null);

/** OpenF1 /laps row to lap_time columns (without race_id / session / driver_id). */
export function lapColumns(lap) {
  return {
    lap: lap.lap_number,
    time_ms: secondsToMs(lap.lap_duration),
    sector1_ms: secondsToMs(lap.duration_sector_1),
    sector2_ms: secondsToMs(lap.duration_sector_2),
    sector3_ms: secondsToMs(lap.duration_sector_3),
    speed_i1: speed(lap.i1_speed),
    speed_i2: speed(lap.i2_speed),
    speed_st: speed(lap.st_speed),
    is_pit_out_lap: lap.is_pit_out_lap === true,
  };
}

/** Picks the F1DB race whose date is within a day of the OpenF1 race session start. */
export function matchRace(races, year, raceStartIso) {
  const start = Date.parse(raceStartIso);
  return (
    races.find((race) => race.year === year && Math.abs(Date.parse(race.date) - start) <= 1.5 * 86_400_000) ?? null
  );
}
