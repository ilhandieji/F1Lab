import "server-only";
import { pointsToNumber } from "@/lib/format/decimal";
import type { CalendarRace, ProgressionSeries, SeasonCalendar } from "@/lib/grid/types";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type { RaceDriverRef } from "@/lib/race/types";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { SeasonCalendarRecords, SeasonRepository } from "@/server/repositories/season.repository";

/** Charts show at most this many drivers; categorical colour slots run out after eight. */
const PROGRESSION_SERIES_LIMIT = 8;

type StandingRow = SeasonCalendarRecords["standings"][number];

/** Season calendar with winners, plus the points progression of the top drivers. */
export class SeasonCalendarService {
  private readonly seasons: SeasonRepository;

  constructor(seasons: SeasonRepository) {
    this.seasons = seasons;
  }

  async getCalendar(year: number): Promise<SeasonCalendar> {
    const records = await this.seasons.findCalendar(year);
    const country = (id: string) => records.countries.get(id);
    const drivers = new Map<string, RaceDriverRef>(
      records.drivers.map((d) => [
        d.id,
        {
          id: d.id,
          name: d.name,
          abbreviation: d.abbreviation,
          nationalityAlpha2: country(d.nationality_country_id)?.alpha2_code ?? null,
          nationalityName: country(d.nationality_country_id)?.name ?? null,
        },
      ]),
    );
    const winnerByRace = new Map(records.winners.map((w) => [w.race_id, w]));
    const sprintRaces = new Set(records.sprintCounts.map((s) => s.race_id));

    const races: CalendarRace[] = records.races.map((race) => {
      const winner = winnerByRace.get(race.id);
      const host = country(race.circuit.country_id);
      const logo = winner ? getTeamLogo(winner.constructor_id, year) : null;
      return {
        round: race.round,
        date: race.date.toISOString().slice(0, 10),
        grandPrixName: grandPrixDisplayName(race),
        grandPrixAbbreviation: race.grand_prix.abbreviation,
        countryAlpha2: host?.alpha2_code ?? null,
        countryName: host?.name ?? null,
        circuitId: race.circuit.id,
        circuitName: race.circuit.name,
        hasSprint: sprintRaces.has(race.id),
        winner: winner ? (drivers.get(winner.driver_id) ?? null) : null,
        winnerTeam: winner
          ? {
              id: winner.constructor_id,
              name: records.constructorNames.get(winner.constructor_id) ?? winner.constructor_id,
              logoPath: logo?.src ?? null,
              lightLogo: logo?.light ?? false,
            }
          : null,
      };
    });

    return { year, races, progression: SeasonCalendarService.progression(records.races, records.standings, drivers) };
  }

  /** Cumulative points per round for the drivers who ended the latest round highest. */
  private static progression(
    races: ReadonlyArray<{ id: number }>,
    standings: readonly StandingRow[],
    drivers: Map<string, RaceDriverRef>,
  ): ProgressionSeries[] {
    const roundIndex = new Map(races.map((race, index) => [race.id, index]));
    const lastRound = Math.max(-1, ...standings.map((s) => roundIndex.get(s.race_id) ?? -1));
    if (lastRound < 0) return [];

    const series = new Map<string, Array<number | null>>();
    const finalPosition = new Map<string, number>();
    for (const row of standings) {
      const index = roundIndex.get(row.race_id);
      if (index === undefined) continue;
      const points = series.get(row.driver_id) ?? Array<number | null>(races.length).fill(null);
      points[index] = pointsToNumber(row.points);
      series.set(row.driver_id, points);
      if (index === lastRound && row.position_number !== null) finalPosition.set(row.driver_id, row.position_number);
    }

    return [...finalPosition.entries()]
      .sort((a, b) => a[1] - b[1])
      .slice(0, PROGRESSION_SERIES_LIMIT)
      .flatMap(([driverId]) => {
        const driver = drivers.get(driverId);
        const points = series.get(driverId);
        return driver && points ? [{ driver, points: points.slice(0, lastRound + 1) }] : [];
      });
  }
}
