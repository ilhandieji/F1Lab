import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import type { TeamInfo } from "@/lib/grid/types";
import { prisma } from "@/lib/prisma";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type { RaceDriverRef } from "@/lib/race/types";
import { getTeamLogo } from "@/lib/team-logos";
import { calendarAge, type CalendarAge } from "./age";

const LIMIT = 10;
const DAY_MS = 86_400_000;

export const DRIVER_RECORD_KEYS = [
  "total_race_wins",
  "total_championship_wins",
  "total_podiums",
  "total_pole_positions",
  "total_fastest_laps",
  "total_grand_slams",
  "total_race_starts",
  "total_driver_of_the_day",
] as const;

export const CONSTRUCTOR_RECORD_KEYS = [
  "total_race_wins",
  "total_championship_wins",
  "total_1_and_2_finishes",
  "total_pole_positions",
  "total_podiums",
  "total_race_starts",
] as const;

export type DriverRecordKey = (typeof DRIVER_RECORD_KEYS)[number];
export type ConstructorRecordKey = (typeof CONSTRUCTOR_RECORD_KEYS)[number];

export type LeaderEntry<T> = { entity: T; value: number };

export type WinnerRecord = {
  driver: RaceDriverRef;
  team: TeamInfo;
  year: number;
  round: number;
  grandPrixName: string;
  /** Age in days at the race, or the grid slot the win came from. Used for ordering. */
  value: number;
  age: CalendarAge | null;
};

export type AllTimeRecords = {
  drivers: Record<DriverRecordKey, LeaderEntry<RaceDriverRef>[]>;
  constructors: Record<ConstructorRecordKey, LeaderEntry<TeamInfo>[]>;
  youngestWinners: WinnerRecord[];
  oldestWinners: WinnerRecord[];
  furthestBackWinners: WinnerRecord[];
};

async function loadCountries() {
  const countries = await prisma.country.findMany();
  return new Map(countries.map((c) => [c.id, c]));
}

function driverRef(
  driver: { id: string; name: string; abbreviation: string; nationality_country_id: string },
  countries: Map<string, { alpha2_code: string; name: string }>,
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

async function driverLeaders(countries: Awaited<ReturnType<typeof loadCountries>>) {
  type DriverRow = Awaited<ReturnType<typeof prisma.driver.findMany>>[number];
  const all: DriverRow[] = await prisma.driver.findMany();
  return topBy(
    all,
    DRIVER_RECORD_KEYS,
    (row, key) => row[key],
    (row) => row.name,
    (row) => driverRef(row, countries),
  ) as AllTimeRecords["drivers"];
}

async function constructorLeaders() {
  type ConstructorRow = { id: string; name: string } & Record<ConstructorRecordKey, number>;
  const all = (await prisma["constructor"].findMany()) as unknown as ConstructorRow[];
  const lastYears = await prisma.season_constructor.groupBy({ by: ["constructor_id"], _max: { year: true } });
  const lastYear = new Map(lastYears.map((row) => [row.constructor_id, row._max.year ?? 0]));
  return topBy(
    all,
    CONSTRUCTOR_RECORD_KEYS,
    (row, key) => row[key],
    (row) => row.name,
    (row) => teamRef(row.id, row.name, lastYear.get(row.id) ?? 0),
  ) as AllTimeRecords["constructors"];
}

async function winnerRecords(countries: Awaited<ReturnType<typeof loadCountries>>) {
  const winners = await prisma.race_data.findMany({ where: { type: "RACE_RESULT", position_number: 1 } });
  const [races, drivers, constructors] = await Promise.all([
    prisma.race.findMany({
      where: { id: { in: [...new Set(winners.map((w) => w.race_id))] } },
      select: { id: true, year: true, round: true, date: true, official_name: true, grand_prix: { select: { short_name: true } } },
    }),
    prisma.driver.findMany({
      where: { id: { in: [...new Set(winners.map((w) => w.driver_id))] } },
      select: { id: true, name: true, abbreviation: true, nationality_country_id: true, date_of_birth: true },
    }),
    prisma["constructor"].findMany({ where: { id: { in: [...new Set(winners.map((w) => w.constructor_id))] } } }),
  ]);
  const raceById = new Map(races.map((r) => [r.id, r]));
  const driverById = new Map(drivers.map((d) => [d.id, d]));
  const constructorName = new Map(constructors.map((c) => [c.id, c.name]));

  const records = winners.flatMap((winner) => {
    const race = raceById.get(winner.race_id);
    const driver = driverById.get(winner.driver_id);
    if (!race || !driver) return [];
    return [
      {
        base: {
          driver: driverRef(driver, countries),
          team: teamRef(winner.constructor_id, constructorName.get(winner.constructor_id) ?? winner.constructor_id, race.year),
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

export async function getAllTimeRecords(): Promise<AllTimeRecords> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db);
  const countries = await loadCountries();
  const [drivers, constructors, winners] = await Promise.all([
    driverLeaders(countries),
    constructorLeaders(),
    winnerRecords(countries),
  ]);
  return { drivers, constructors, ...winners };
}

