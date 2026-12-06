import "server-only";
import type { TeamInfo } from "@/lib/grid/types";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type { RaceDriverRef } from "@/lib/race/types";
import { calendarAge } from "@/lib/records/age";
import {
  CONSTRUCTOR_RECORD_KEYS,
  DRIVER_RECORD_KEYS,
  type AllTimeRecords,
  type ConstructorRecordKey,
} from "@/lib/records/types";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { RecordsRepository } from "@/server/repositories/records.repository";

/** Entries per leaderboard. */
const LIMIT = 10;
const DAY_MS = 86_400_000;

type CountryMap = Awaited<ReturnType<RecordsRepository["allCountries"]>>;

function driverRef(
  driver: { id: string; name: string; abbreviation: string; nationality_country_id: string },
  countries: CountryMap,
): RaceDriverRef {
  const country = countries.get(driver.nationality_country_id);
  return {
    id: driver.id,
    name: driver.name,
    abbreviation: driver.abbreviation,
    nationalityAlpha2: country?.alpha2_code ?? null,
    nationalityName: country?.name ?? null,
  };
}

function teamRef(id: string, name: string, year: number): TeamInfo {
  const logo = getTeamLogo(id, year);
  return { id, name, logoPath: logo?.src ?? null, lightLogo: logo?.light ?? false };
}

function topBy<T, K extends string>(
  rows: readonly T[],
  keys: readonly K[],
  value: (row: T, key: K) => number,
  name: (row: T) => string,
  map: (row: T) => unknown,
) {
  return Object.fromEntries(
    keys.map((key) => [
      key,
      rows
        .filter((row) => value(row, key) > 0)
        .sort((a, b) => value(b, key) - value(a, key) || name(a).localeCompare(name(b)))
        .slice(0, LIMIT)
        .map((row) => ({ entity: map(row), value: value(row, key) })),
    ]),
  );
}

/** All-time leaderboards: career totals and the youngest, oldest and furthest-back winners. */
export class RecordsService {
  private readonly records: RecordsRepository;

  constructor(records: RecordsRepository) {
    this.records = records;
  }

  async getAllTime(): Promise<AllTimeRecords> {
    const countries = await this.records.allCountries();
    const [drivers, constructors, winners] = await Promise.all([
      this.driverLeaders(countries),
      this.constructorLeaders(),
      this.winnerRecords(countries),
    ]);
    return { drivers, constructors, ...winners };
  }

  private async driverLeaders(countries: CountryMap) {
    const all = await this.records.allDrivers();
    return topBy(
      all,
      DRIVER_RECORD_KEYS,
      (row, key) => row[key],
      (row) => row.name,
      (row) => driverRef(row, countries),
    ) as AllTimeRecords["drivers"];
  }

  private async constructorLeaders() {
    type ConstructorRow = { id: string; name: string } & Record<ConstructorRecordKey, number>;
    const [all, lastYear] = await Promise.all([this.records.allConstructors(), this.records.lastSeasonByConstructor()]);
    return topBy(
      all as unknown as ConstructorRow[],
      CONSTRUCTOR_RECORD_KEYS,
      (row, key) => row[key],
      (row) => row.name,
      (row) => teamRef(row.id, row.name, lastYear.get(row.id) ?? 0),
    ) as AllTimeRecords["constructors"];
  }

  private async winnerRecords(countries: CountryMap) {
    const { winners, raceById, driverById, constructorNames } = await this.records.raceWins();

    const records = winners.flatMap((winner) => {
      const race = raceById.get(winner.race_id);
      const driver = driverById.get(winner.driver_id);
      if (!race || !driver) return [];
      return [
        {
          base: {
            driver: driverRef(driver, countries),
            team: teamRef(winner.constructor_id, constructorNames.get(winner.constructor_id) ?? winner.constructor_id, race.year),
            year: race.year,
            round: race.round,
            grandPrixName: grandPrixDisplayName(race),
          },
          ageDays: Math.floor((race.date.getTime() - driver.date_of_birth.getTime()) / DAY_MS),
          age: calendarAge(driver.date_of_birth, race.date),
          grid: winner.race_grid_position_number,
        },
      ];
    });

    const byAge = [...records].sort((a, b) => a.ageDays - b.ageDays);
    return {
      youngestWinners: byAge.slice(0, LIMIT).map((r) => ({ ...r.base, value: r.ageDays, age: r.age })),
      oldestWinners: byAge.reverse().slice(0, LIMIT).map((r) => ({ ...r.base, value: r.ageDays, age: r.age })),
      furthestBackWinners: records
        .filter((r) => r.grid !== null)
        .sort((a, b) => (b.grid ?? 0) - (a.grid ?? 0) || a.base.year - b.base.year)
        .slice(0, LIMIT)
        .map((r) => ({ ...r.base, value: r.grid ?? 0, age: null })),
    };
  }
}
