import "server-only";
import { Repository, uniqueIds } from "./repository";

type DriverRecord = {
  id: string;
  first_name: string;
  last_name: string;
  nationalityAlpha2: string | null;
  nationalityName: string | null;
};

/** Thrown when F1DB rows reference a driver, team or race that is not in the dump. */
export class MissingSeasonRecordError extends Error {
  constructor(label: string, id: string | number) {
    super(`Season records reference a missing ${label}: ${id}`);
    this.name = "MissingSeasonRecordError";
  }
}

function requireRecord<T>(records: Map<string | number, T>, id: string | number, label: string): T {
  const record = records.get(id);
  if (!record) throw new MissingSeasonRecordError(label, id);
  return record;
}

export class SeasonRepository extends Repository {
  /** Standings, entries and results of a season, joined with drivers, teams and races. */
  async findSeason(year: number) {
    const [driverStandings, constructorStandings, seasonConstructors, entrantDrivers, raceResults, sprintResults, raceById] =
      await Promise.all([
        this.db.season_driver_standing.findMany({
          where: { year },
          select: { driver_id: true, position_display_order: true, position_text: true, points: true },
          orderBy: { position_display_order: "asc" },
        }),
        this.db.season_constructor_standing.findMany({ where: { year }, orderBy: { position_display_order: "asc" } }),
        this.db.season_constructor.findMany({ where: { year } }),
        this.db.season_entrant_driver.findMany({ where: { year } }),
        this.db.race_data.findMany({ where: { type: "RACE_RESULT", race: { year } } }),
        this.db.race_data.findMany({ where: { type: "SPRINT_RACE_RESULT", race: { year } } }),
        this.seasonRacesById(year),
      ]);

    const [constructors, drivers] = await Promise.all([
      this.constructorRefs(
        [...constructorStandings, ...seasonConstructors, ...entrantDrivers, ...raceResults, ...sprintResults].map(
          (row) => row.constructor_id,
        ),
      ),
      this.driverRecords([...driverStandings, ...entrantDrivers, ...raceResults].map((row) => row.driver_id)),
    ]);
    const constructor = (id: string) => requireRecord(constructors, id, "constructor");
    const driver = (id: string) => requireRecord(drivers, id, "driver");

    return {
      driverStandings: driverStandings.map((row) => ({ ...row, driver: driver(row.driver_id) })),
      constructorStandings: constructorStandings.map((row) => ({ ...row, constructor: constructor(row.constructor_id) })),
      seasonConstructors: seasonConstructors.map((row) => ({ ...row, constructor: constructor(row.constructor_id) })),
      entrantDrivers: entrantDrivers.map((row) => ({
        ...row,
        constructor: constructor(row.constructor_id),
        driver: driver(row.driver_id),
      })),
      raceResults: raceResults.map((row) => ({
        ...row,
        constructor: constructor(row.constructor_id),
        driver: driver(row.driver_id),
        race: requireRecord(raceById, row.race_id, "race"),
      })),
      sprintResults: sprintResults.map((row) => ({ ...row, constructor: constructor(row.constructor_id) })),
    };
  }

  /** Races of a season with winners, sprint flags and per-race driver standings. */
  async findCalendar(year: number) {
    const races = await this.db.race.findMany({
      where: { year },
      orderBy: { round: "asc" },
      include: {
        grand_prix: { select: { short_name: true, abbreviation: true } },
        circuit: { select: { id: true, name: true, country_id: true } },
      },
    });
    const raceIds = races.map((race) => race.id);
    const [winners, sprintCounts, standings] = await Promise.all([
      this.db.race_data.findMany({ where: { race_id: { in: raceIds }, type: "RACE_RESULT", position_number: 1 } }),
      this.db.race_data.groupBy({
        by: ["race_id"],
        where: { race_id: { in: raceIds }, type: "SPRINT_RACE_RESULT" },
        _count: { _all: true },
      }),
      this.db.race_driver_standing.findMany({ where: { race_id: { in: raceIds } } }),
    ]);
    const [drivers, constructorNames] = await Promise.all([
      this.db.driver.findMany({
        where: { id: { in: uniqueIds([...winners, ...standings].map((row) => row.driver_id)) } },
        select: { id: true, name: true, abbreviation: true, nationality_country_id: true },
      }),
      this.constructorNames(winners.map((w) => w.constructor_id)),
    ]);
    const countries = await this.countriesById([
      ...races.map((race) => race.circuit.country_id),
      ...drivers.map((driver) => driver.nationality_country_id),
    ]);
    return { races, winners, sprintCounts, standings, drivers, constructorNames, countries };
  }

  /** Constructor that won the most races in a season, best first. */
  async constructorsByWins(year: number): Promise<string[]> {
    const races = await this.db.race.findMany({ where: { year }, select: { id: true } });
    const winners = await this.db.race_data.findMany({
      where: { race_id: { in: races.map((race) => race.id) }, type: "RACE_RESULT", position_number: 1 },
    });
    const wins = new Map<string, number>();
    for (const winner of winners) wins.set(winner.constructor_id, (wins.get(winner.constructor_id) ?? 0) + 1);
    return [...wins].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }

  private async driverRecords(ids: Iterable<string>): Promise<Map<string, DriverRecord>> {
    const list = uniqueIds(ids);
    const rows = list.length
      ? await this.db.driver.findMany({
          where: { id: { in: list } },
          select: { id: true, first_name: true, last_name: true, nationality_country_id: true },
        })
      : [];
    const countries = await this.countriesById(rows.map((row) => row.nationality_country_id));
    return new Map(
      rows.map((row) => {
        const country = Repository.countryRef(countries, row.nationality_country_id);
        return [
          row.id,
          {
            id: row.id,
            first_name: row.first_name,
            last_name: row.last_name,
            nationalityAlpha2: country.alpha2Code,
            nationalityName: country.name,
          },
        ];
      }),
    );
  }
}

export type SeasonRecords = Awaited<ReturnType<SeasonRepository["findSeason"]>>;
export type SeasonCalendarRecords = Awaited<ReturnType<SeasonRepository["findCalendar"]>>;
