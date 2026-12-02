import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import { pointsToNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import { neutralisationPeriods, type NeutralisationPeriod } from "./neutralisation";
import type { RaceDriverRef } from "./types";

export type LapSeries = {
  driver: RaceDriverRef;
  finishOrder: number;
  /** Index i is lap i + 1. */
  positions: Array<number | null>;
  lapTimesMs: Array<number | null>;
  pitOutLaps: number[];
};

export type StintBar = { compound: string | null; fromLap: number; toLap: number; tyreAge: number | null };

export type RaceLapData = {
  session: string;
  totalLaps: number;
  series: LapSeries[];
  neutralisations: NeutralisationPeriod[];
  stints: Array<{ driver: RaceDriverRef; finishOrder: number; bars: StintBar[] }>;
};

export type RaceWeather = {
  source: "openf1" | "open-meteo";
  airTempC: number | null;
  trackTempC: number | null;
  humidityPct: number | null;
  windKmh: number | null;
  precipitationMm: number | null;
  rainfall: boolean | null;
  weatherCode: number | null;
};

const num = (value: unknown) => (value === null || value === undefined ? null : pointsToNumber(value));

export async function getRaceWeather(raceId: number, session = "R"): Promise<RaceWeather | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.weather, entityTag.race(raceId));
  const rows = await prisma.session_weather.findMany({ where: { race_id: raceId, session } });
  // Prefer the trackside station; fall back to the reanalysis.
  const row = rows.find((r) => r.source === "openf1") ?? rows.find((r) => r.source === "open-meteo");
  if (!row) return null;
  return {
    source: row.source === "openf1" ? "openf1" : "open-meteo",
    airTempC: num(row.air_temp_c),
    trackTempC: num(row.track_temp_c),
    humidityPct: num(row.humidity_pct),
    windKmh: num(row.wind_speed_kmh),
    precipitationMm: num(row.precipitation_mm),
    rainfall: row.rainfall,
    weatherCode: row.weather_code,
  };
}

/** Which lap-data views exist for a race, without loading the rows. */
export async function getRaceLapAvailability(raceId: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.laps, entityTag.race(raceId));
  const [laps, stints] = await Promise.all([
    prisma.lap_time.count({ where: { race_id: raceId, session: "R" } }),
    prisma.stint.count({ where: { race_id: raceId, session: "R" } }),
  ]);
  return { laps: laps > 0, stints: stints > 0 };
}

export async function getRaceLapData(
  raceId: number,
  raceLaps: number,
  drivers: readonly RaceDriverRef[],
): Promise<RaceLapData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.laps, entityTag.race(raceId));
  const session = "R";
  const [laps, stints, control] = await Promise.all([
    prisma.lap_time.findMany({
      where: { race_id: raceId, session, lap: { lte: raceLaps } },
      orderBy: [{ driver_id: "asc" }, { lap: "asc" }],
    }),
    prisma.stint.findMany({ where: { race_id: raceId, session }, orderBy: [{ driver_id: "asc" }, { stint: "asc" }] }),
    prisma.race_control.findMany({ where: { race_id: raceId, session }, orderBy: { seq: "asc" } }),
  ]);
  if (laps.length === 0) return null;

  const totalLaps = Math.max(...laps.map((l) => l.lap));
  const order = new Map(drivers.map((d, i) => [d.id, i]));
  const driverById = new Map(drivers.map((d) => [d.id, d]));
  const ref = (id: string): RaceDriverRef =>
    driverById.get(id) ?? { id, name: id, abbreviation: id.slice(0, 3).toUpperCase(), nationalityAlpha2: null, nationalityName: null };

  const series = [...Map.groupBy(laps, (l) => l.driver_id)].map(([driverId, rows]) => {
    const positions = Array<number | null>(totalLaps).fill(null);
    const lapTimesMs = Array<number | null>(totalLaps).fill(null);
    const pitOutLaps: number[] = [];
    for (const row of rows) {
      positions[row.lap - 1] = row.position;
      lapTimesMs[row.lap - 1] = row.time_ms;
      if (row.is_pit_out_lap) pitOutLaps.push(row.lap);
    }
    return { driver: ref(driverId), finishOrder: order.get(driverId) ?? 999, positions, lapTimesMs, pitOutLaps };
  });
  series.sort((a, b) => a.finishOrder - b.finishOrder);

  const stintRows = [...Map.groupBy(stints, (s) => s.driver_id)].map(([driverId, rows]) => ({
    driver: ref(driverId),
    finishOrder: order.get(driverId) ?? 999,
    bars: rows.map((s) => ({
      compound: s.compound,
      fromLap: s.lap_start ?? 1,
      toLap: s.lap_end ?? totalLaps,
      tyreAge: s.tyre_age_at_start,
    })),
  }));
  stintRows.sort((a, b) => a.finishOrder - b.finishOrder);

  return { session, totalLaps, series, neutralisations: neutralisationPeriods(control, totalLaps), stints: stintRows };
}
