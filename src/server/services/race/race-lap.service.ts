import "server-only";
import { pointsToNumber } from "@/lib/format/decimal";
import { neutralisationPeriods } from "@/lib/race/neutralisation";
import type { RaceDriverRef, RaceLapData, RaceWeather } from "@/lib/race/types";
import { RACE_SESSION, type RaceRepository } from "@/server/repositories/race.repository";

const num = (value: unknown) => (value === null || value === undefined ? null : pointsToNumber(value));

/** Drivers missing from the classification sort after everyone who is in it. */
const UNCLASSIFIED_ORDER = 999;

/** Lap charts, tyre strategy and weather of a race, from the f1lab ingest tables. */
export class RaceLapService {
  private readonly races: RaceRepository;

  constructor(races: RaceRepository) {
    this.races = races;
  }

  async getWeather(raceId: number, session = RACE_SESSION): Promise<RaceWeather | null> {
    const rows = await this.races.findWeather(raceId, session);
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
  async getAvailability(raceId: number) {
    const { laps, stints } = await this.races.countLapData(raceId);
    return { laps: laps > 0, stints: stints > 0 };
  }

  async getLapData(raceId: number, raceLaps: number, drivers: readonly RaceDriverRef[]): Promise<RaceLapData | null> {
    const session = RACE_SESSION;
    const { laps, stints, control } = await this.races.findLapData(raceId, raceLaps);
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
      return { driver: ref(driverId), finishOrder: order.get(driverId) ?? UNCLASSIFIED_ORDER, positions, lapTimesMs, pitOutLaps };
    });
    series.sort((a, b) => a.finishOrder - b.finishOrder);

    const stintRows = [...Map.groupBy(stints, (s) => s.driver_id)].map(([driverId, rows]) => ({
      driver: ref(driverId),
      finishOrder: order.get(driverId) ?? UNCLASSIFIED_ORDER,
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
}
