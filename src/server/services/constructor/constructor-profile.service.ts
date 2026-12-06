import "server-only";
import type { ConstructorProfile } from "@/lib/constructor/types";
import { pointsToNumber } from "@/lib/format/decimal";
import type { ConstructorProfileRecord, ConstructorRepository } from "@/server/repositories/constructor.repository";

/** Builds the constructor profile view: identity, career totals and chronology. */
export class ConstructorProfileService {
  private readonly constructors: ConstructorRepository;

  constructor(constructors: ConstructorRepository) {
    this.constructors = constructors;
  }

  async getProfile(constructorId: string): Promise<ConstructorProfile | null> {
    const bundle = await this.constructors.findProfile(constructorId);
    if (!bundle) return null;

    const { record, countryName, countryAlpha2, seasonYears, chronology } = bundle;
    const debutYear = seasonYears[0] ?? new Date().getFullYear();

    return {
      id: record.id,
      name: record.name,
      fullName: record.full_name,
      country: countryName,
      countryAlpha2,
      careerTotals: ConstructorProfileService.careerTotals(record),
      careerYears: seasonYears,
      debutYear,
      defaultSeason: seasonYears.at(-1) ?? debutYear,
      chronology: chronology.flatMap((link) =>
        link.otherConstructor
          ? [
              {
                otherConstructorId: link.other_constructor_id,
                otherConstructorName: link.otherConstructor.name,
                otherConstructorCountryAlpha2: link.otherConstructor.countryAlpha2,
                otherConstructorCountryName: link.otherConstructor.countryName,
                yearFrom: link.year_from,
                yearTo: link.year_to,
              },
            ]
          : [],
      ),
    };
  }

  private static careerTotals(record: ConstructorProfileRecord["record"]): ConstructorProfile["careerTotals"] {
    return {
      championshipWins: record.total_championship_wins,
      raceWins: record.total_race_wins,
      oneTwoFinishes: record.total_1_and_2_finishes,
      podiums: record.total_podiums,
      podiumRaces: record.total_podium_races,
      polePositions: record.total_pole_positions,
      fastestLaps: record.total_fastest_laps,
      careerPoints: pointsToNumber(record.total_points),
      championshipPoints: pointsToNumber(record.total_championship_points),
      raceEntries: record.total_race_entries,
      raceStarts: record.total_race_starts,
      raceLaps: record.total_race_laps,
      bestChampionshipPosition: record.best_championship_position,
      bestRaceResult: record.best_race_result,
      sprintRaceWins: record.total_sprint_race_wins,
    };
  }
}
