import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import { pointsToNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type { RaceDriverRef } from "@/lib/race/types";
import { getTeamLogo } from "@/lib/team-logos";
import type { TeamInfo } from "./types";

export type CalendarRace = {
  round: number;
  date: string;
  grandPrixName: string;
  grandPrixAbbreviation: string;
  countryAlpha2: string | null;
  countryName: string | null;
  circuitId: string;
  circuitName: string;
  hasSprint: boolean;
  winner: RaceDriverRef | null;
  winnerTeam: TeamInfo | null;
};

export type ProgressionSeries = {
  driver: RaceDriverRef;
  /** Cumulative championship points after each round; null before the driver's first standing. */
  points: Array<number | null>;
};

export type SeasonCalendar = {
  year: number;
  races: CalendarRace[];
  progression: ProgressionSeries[];
};

/** Charts show at most this many drivers; categorical colour slots run out after eight. */
export const PROGRESSION_SERIES_LIMIT = 8;

async function loadSeasonCalendarRecords(year: number) {
  const races = await prisma.race.findMany({
    where: { year },
    orderBy: { round: "asc" },
    include: {
      grand_prix: { select: { short_name: true, abbreviation: true } },
      circuit: { select: { id: true, name: true, country_id: true } },
    },
  });
  const raceIds = races.map((race) => race.id);
  const [winners, sprintCounts, standings] = await Promise.all([
    prisma.race_data.findMany({ where: { race_id: { in: raceIds }, type: "RACE_RESULT", position_number: 1 } }),
    prisma.race_data.groupBy({
      by: ["race_id"],
      where: { race_id: { in: raceIds }, type: "SPRINT_RACE_RESULT" },
      _count: { _all: true },
    }),
    prisma.race_driver_standing.findMany({ where: { race_id: { in: raceIds } } }),
  ]);
  const driverIds = [...new Set([...winners.map((w) => w.driver_id), ...standings.map((s) => s.driver_id)])];
  const [drivers, constructors] = await Promise.all([
    prisma.driver.findMany({
      where: { id: { in: driverIds } },
      select: { id: true, name: true, abbreviation: true, nationality_country_id: true },
    }),
    prisma["constructor"].findMany({ where: { id: { in: [...new Set(winners.map((w) => w.constructor_id))] } } }),
  ]);
  const countryIds = new Set([...races.map((r) => r.circuit.country_id), ...drivers.map((d) => d.nationality_country_id)]);
  const countries = await prisma.country.findMany({ where: { id: { in: [...countryIds] } } });
  return { races, winners, sprintCounts, standings, drivers, constructors, countries };
}

export async function getSeasonCalendar(year: number): Promise<SeasonCalendar> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.season(year));
  const records = await loadSeasonCalendarRecords(year);
  const countryById = new Map(records.countries.map((c) => [c.id, c]));
  const driverById = new Map<string, RaceDriverRef>(
    records.drivers.map((d) => {
      const country = countryById.get(d.nationality_country_id);
      return [
        d.id,
        {
          id: d.id,
          name: d.name,
          abbreviation: d.abbreviation,
          nationalityAlpha2: country?.alpha2_code ?? null,
          nationalityName: country?.name ?? null,
        },
      ];
    }),
  );
  const constructorName = new Map(records.constructors.map((c) => [c.id, c.name]));
  const winnerByRace = new Map(records.winners.map((w) => [w.race_id, w]));
  const sprintRaces = new Set(records.sprintCounts.map((s) => s.race_id));

  const races: CalendarRace[] = records.races.map((race) => {
    const winner = winnerByRace.get(race.id);
    const country = countryById.get(race.circuit.country_id);
    const logo = winner ? getTeamLogo(winner.constructor_id, year) : null;
    return {
      round: race.round,
      date: race.date.toISOString().slice(0, 10),
      grandPrixName: grandPrixDisplayName(race),
      grandPrixAbbreviation: race.grand_prix.abbreviation,
      countryAlpha2: country?.alpha2_code ?? null,
      countryName: country?.name ?? null,
      circuitId: race.circuit.id,
      circuitName: race.circuit.name,
      hasSprint: sprintRaces.has(race.id),
      winner: winner ? (driverById.get(winner.driver_id) ?? null) : null,
      winnerTeam: winner
        ? {
            id: winner.constructor_id,
            name: constructorName.get(winner.constructor_id) ?? winner.constructor_id,
            logoPath: logo?.src ?? null,
            lightLogo: logo?.light ?? false,
          }
        : null,
    };
  });

  return { year, races, progression: buildProgression(records.races, records.standings, driverById) };
}

type StandingRow = { race_id: number; driver_id: string; points: unknown; position_number: number | null };

function buildProgression(
  races: ReadonlyArray<{ id: number }>,
  standings: readonly StandingRow[],
  driverById: Map<string, RaceDriverRef>,
): ProgressionSeries[] {
  const roundIndex = new Map(races.map((race, index) => [race.id, index]));
  const lastRaceWithStandings = Math.max(-1, ...standings.map((s) => roundIndex.get(s.race_id) ?? -1));
  if (lastRaceWithStandings < 0) return [];

  const series = new Map<string, Array<number | null>>();
  const finalPosition = new Map<string, number>();
  for (const row of standings) {
    const index = roundIndex.get(row.race_id);
    if (index === undefined) continue;
    const points = series.get(row.driver_id) ?? Array<number | null>(races.length).fill(null);
    points[index] = pointsToNumber(row.points);
    series.set(row.driver_id, points);
    if (index === lastRaceWithStandings && row.position_number !== null) {
      finalPosition.set(row.driver_id, row.position_number);
    }
  }

  return [...finalPosition.entries()]
    .sort((a, b) => a[1] - b[1])
    .slice(0, PROGRESSION_SERIES_LIMIT)
    .flatMap(([driverId]) => {
      const driver = driverById.get(driverId);
      const points = series.get(driverId);
      return driver && points ? [{ driver, points: points.slice(0, lastRaceWithStandings + 1) }] : [];
    });
}
