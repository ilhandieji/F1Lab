import "server-only";
import { pointsToNumber } from "@/lib/format/decimal";
import type { DriverRaceResult, DriverSeasonView, DriverSprintResult, DriverTeamStint } from "@/lib/driver/types";
import { circuitCountry, grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import { isRetirement, racePointsToNumber } from "@/lib/race/result";
import type { DriverRepository, DriverSeasonRecord } from "@/server/repositories/driver.repository";
import type { ConstructorRef } from "@/server/repositories/repository";
import { TeamCatalog } from "@/server/services/season/team-catalog";

type RaceRow = DriverSeasonRecord["raceResults"][number];
type ResolvedRow = RaceRow & { race: NonNullable<RaceRow["race"]>; constructor: ConstructorRef };

function hasRaceAndTeam(row: RaceRow): row is ResolvedRow {
  return row.race !== null && row.constructor !== null;
}

function raceIdentity(row: ResolvedRow) {
  const country = circuitCountry(row.race);
  return {
    round: row.race.round,
    grandPrixName: grandPrixDisplayName(row.race),
    countryAlpha2: country.alpha2,
    countryName: country.name,
  };
}

/** Builds one season of a driver's career: teams, standing, totals, races and sprints. */
export class DriverSeasonService {
  private readonly drivers: DriverRepository;

  constructor(drivers: DriverRepository) {
    this.drivers = drivers;
  }

  async getSeason(driverId: string, year: number): Promise<DriverSeasonView> {
    const records = await this.drivers.findSeason(driverId, year);
    const teams = new TeamCatalog(year);

    const teamStints: DriverTeamStint[] = records.entrantDrivers.flatMap((entry) =>
      entry.constructor
        ? [{ team: teams.register(entry.constructor), rounds: entry.rounds, roundsText: entry.rounds_text, testDriver: entry.test_driver }]
        : [],
    );

    const races: DriverRaceResult[] = records.raceResults
      .filter(hasRaceAndTeam)
      .map((result) => ({
        ...raceIdentity(result),
        team: teams.register(result.constructor),
        gridPosition: result.race_grid_position_text,
        finishPosition: result.position_text,
        finishNumber: result.position_number,
        points: racePointsToNumber(result.race_points),
        pole: result.race_pole_position ?? false,
        fastestLap: result.race_fastest_lap ?? false,
        retired: isRetirement(result.position_text, result.race_reason_retired),
        retirementReason: result.race_reason_retired,
        driverOfTheDay: result.race_driver_of_the_day ?? false,
      }))
      .sort((a, b) => a.round - b.round);

    const sprints: DriverSprintResult[] = records.sprintResults
      .filter(hasRaceAndTeam)
      .map((result) => ({
        ...raceIdentity(result),
        team: teams.register(result.constructor),
        finishPosition: result.position_text,
        points: racePointsToNumber(result.race_points),
      }))
      .sort((a, b) => a.round - b.round);

    return {
      year,
      standing: DriverSeasonService.standing(records.standing),
      totals: DriverSeasonService.totals(records.seasonDriver),
      teams: teamStints,
      races,
      sprints,
    };
  }

  private static standing(standing: DriverSeasonRecord["standing"]): DriverSeasonView["standing"] {
    if (!standing) return null;
    return {
      position: standing.position_text,
      positionNumber: standing.position_number,
      points: pointsToNumber(standing.points),
      championshipWon: standing.championship_won,
    };
  }

  private static totals(season: DriverSeasonRecord["seasonDriver"]): DriverSeasonView["totals"] {
    if (!season) return null;
    return {
      raceEntries: season.total_race_entries,
      raceStarts: season.total_race_starts,
      wins: season.total_race_wins,
      podiums: season.total_podiums,
      polePositions: season.total_pole_positions,
      fastestLaps: season.total_fastest_laps,
      points: pointsToNumber(season.total_points),
      grandSlams: season.total_grand_slams,
      sprintRaceWins: season.total_sprint_race_wins,
      driverOfTheDay: season.total_driver_of_the_day,
    };
  }
}
