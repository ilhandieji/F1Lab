import "server-only";
import { Repository, uniqueIds } from "./repository";

const DRIVER_SELECT = { id: true, name: true, abbreviation: true, nationality_country_id: true } as const;
const NEIGHBOUR_SELECT = { year: true, round: true, official_name: true, grand_prix: { select: { short_name: true } } } as const;

/** Lap data comes from the main race only. */
export const RACE_SESSION = "R";

export class RaceRepository extends Repository {
  /** One race weekend: every session row, standings after the race and the neighbouring races. */
  async findWeekend(year: number, round: number) {
    const race = await this.db.race.findUnique({
      where: { year_round: { year, round } },
      include: {
        grand_prix: { select: { short_name: true } },
        circuit: { select: { id: true, name: true, place_name: true, country_id: true, type: true } },
      },
    });
    if (!race) return null;

    const [rows, driverStandings, constructorStandings, roundsInSeason, previous, next] = await Promise.all([
      this.db.race_data.findMany({
        where: { race_id: race.id },
        orderBy: [{ type: "asc" }, { position_display_order: "asc" }],
      }),
      this.db.race_driver_standing.findMany({
        where: { race_id: race.id },
        orderBy: { position_display_order: "asc" },
        include: { driver: { select: DRIVER_SELECT } },
      }),
      this.db.race_constructor_standing.findMany({
        where: { race_id: race.id },
        orderBy: { position_display_order: "asc" },
      }),
      this.db.race.count({ where: { year } }),
      this.db.race.findFirst({
        where: { OR: [{ year, round: { lt: round } }, { year: { lt: year } }] },
        orderBy: [{ year: "desc" }, { round: "desc" }],
        select: NEIGHBOUR_SELECT,
      }),
      this.db.race.findFirst({
        where: { OR: [{ year, round: { gt: round } }, { year: { gt: year } }] },
        orderBy: [{ year: "asc" }, { round: "asc" }],
        select: NEIGHBOUR_SELECT,
      }),
    ]);

    const drivers = new Map(driverStandings.map((row) => [row.driver.id, row.driver]));
    const missingDriverIds = uniqueIds(rows.map((row) => row.driver_id)).filter((id) => !drivers.has(id));
    if (missingDriverIds.length) {
      const extra = await this.db.driver.findMany({ where: { id: { in: missingDriverIds } }, select: DRIVER_SELECT });
      for (const driver of extra) drivers.set(driver.id, driver);
    }

    const [countries, constructorNames] = await Promise.all([
      this.countriesById([race.circuit.country_id, ...[...drivers.values()].map((d) => d.nationality_country_id)]),
      this.constructorNames([...rows, ...constructorStandings].map((row) => row.constructor_id)),
    ]);

    return { race, rows, driverStandings, constructorStandings, roundsInSeason, previous, next, countries, drivers, constructorNames };
  }

  async findWeather(raceId: number, session: string) {
    return this.db.session_weather.findMany({ where: { race_id: raceId, session } });
  }

  async countLapData(raceId: number) {
    const [laps, stints] = await Promise.all([
      this.db.lap_time.count({ where: { race_id: raceId, session: RACE_SESSION } }),
      this.db.stint.count({ where: { race_id: raceId, session: RACE_SESSION } }),
    ]);
    return { laps, stints };
  }

  /** Lap times, tyre stints and race-control messages of the race session. */
  async findLapData(raceId: number, maxLap: number) {
    const where = { race_id: raceId, session: RACE_SESSION };
    const [laps, stints, control] = await Promise.all([
      this.db.lap_time.findMany({
        where: { ...where, lap: { lte: maxLap } },
        orderBy: [{ driver_id: "asc" }, { lap: "asc" }],
      }),
      this.db.stint.findMany({ where, orderBy: [{ driver_id: "asc" }, { stint: "asc" }] }),
      this.db.race_control.findMany({ where, orderBy: { seq: "asc" } }),
    ]);
    return { laps, stints, control };
  }
}

export type RaceWeekendRecords = NonNullable<Awaited<ReturnType<RaceRepository["findWeekend"]>>>;
export type RaceLapRecords = Awaited<ReturnType<RaceRepository["findLapData"]>>;
