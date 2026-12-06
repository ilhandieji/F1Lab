import "server-only";
import { Repository, uniqueIds } from "./repository";

export class RecordsRepository extends Repository {
  async allCountries() {
    const rows = await this.db.country.findMany();
    return new Map(rows.map((country) => [country.id, country]));
  }

  async allDrivers() {
    return this.db.driver.findMany();
  }

  async allConstructors() {
    return this.db["constructor"].findMany();
  }

  /** Last season each constructor raced, so its logo matches its final era. */
  async lastSeasonByConstructor(): Promise<Map<string, number>> {
    const rows = await this.db.season_constructor.groupBy({ by: ["constructor_id"], _max: { year: true } });
    return new Map(rows.map((row) => [row.constructor_id, row._max.year ?? 0]));
  }

  /** Every race win with its race, driver (incl. birth date) and team name. */
  async raceWins() {
    const winners = await this.db.race_data.findMany({ where: { type: "RACE_RESULT", position_number: 1 } });
    const [races, drivers, constructorNames] = await Promise.all([
      this.db.race.findMany({
        where: { id: { in: uniqueIds(winners.map((w) => w.race_id)) } },
        select: { id: true, year: true, round: true, date: true, official_name: true, grand_prix: { select: { short_name: true } } },
      }),
      this.db.driver.findMany({
        where: { id: { in: uniqueIds(winners.map((w) => w.driver_id)) } },
        select: { id: true, name: true, abbreviation: true, nationality_country_id: true, date_of_birth: true },
      }),
      this.constructorNames(winners.map((w) => w.constructor_id)),
    ]);
    return {
      winners,
      raceById: new Map(races.map((race) => [race.id, race])),
      driverById: new Map(drivers.map((driver) => [driver.id, driver])),
      constructorNames,
    };
  }
}
