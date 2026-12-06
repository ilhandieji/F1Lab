import "server-only";
import type { ConstructorSeasonView } from "@/lib/constructor/types";
import { pointsToNumber } from "@/lib/format/decimal";
import { circuitCountry, grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import { isRetirement, racePointsToNumber } from "@/lib/race/result";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { ConstructorRepository, ConstructorSeasonRecord } from "@/server/repositories/constructor.repository";
import type { PortraitMap, PortraitRepository } from "@/server/repositories/portrait.repository";

type Records = ConstructorSeasonRecord;
type RaceRef = NonNullable<Records["raceResults"][number]["race"]>;
type DriverRow = NonNullable<Records["raceResults"][number]["driver"]>;

function decimalToNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function raceIdentity(race: RaceRef) {
  const country = circuitCountry(race);
  return { round: race.round, grandPrixName: grandPrixDisplayName(race), countryAlpha2: country.alpha2, countryName: country.name };
}

function nationality(driver: DriverRow) {
  const country = driver.country_driver_nationality_country_idTocountry;
  return { nationalityAlpha2: country?.alpha2_code ?? null, nationalityName: country?.name ?? null };
}

/** True when every listed property of `row` is set. Narrows the joined rows the repository returns. */
function joined<T, K extends keyof T>(row: T, ...keys: K[]): row is T & { [P in K]: NonNullable<T[P]> } {
  return keys.every((key) => row[key] !== null && row[key] !== undefined);
}

/** Builds one season of a constructor: entries, lineup, equipment, progression and results. */
export class ConstructorSeasonService {
  private readonly constructors: ConstructorRepository;
  private readonly portraits: PortraitRepository;

  constructor(constructors: ConstructorRepository, portraits: PortraitRepository) {
    this.constructors = constructors;
    this.portraits = portraits;
  }

  async getSeason(constructorId: string, year: number, constructorName: string): Promise<ConstructorSeasonView> {
    const records = await this.constructors.findSeason(constructorId, year);
    const portraits = await this.portraits.portraitMap([
      ...records.entrantDrivers.map((entry) => entry.driver_id),
      ...records.raceResults.map((result) => result.driver_id),
    ]);
    const logo = getTeamLogo(constructorId, year);

    return {
      year,
      team: { id: constructorId, name: constructorName, logoPath: logo?.src ?? null, lightLogo: logo?.light ?? false },
      standing: ConstructorSeasonService.standing(records.standing),
      totals: ConstructorSeasonService.totals(records.seasonConstructor),
      ...ConstructorSeasonService.equipment(records),
      lineup: ConstructorSeasonService.lineup(records, portraits, year),
      championshipProgression: ConstructorSeasonService.progression(records),
      races: ConstructorSeasonService.races(records, portraits, year),
    };
  }

  private static standing(standing: Records["standing"]): ConstructorSeasonView["standing"] {
    if (!standing) return null;
    return {
      position: standing.position_text,
      positionNumber: standing.position_number,
      points: pointsToNumber(standing.points),
      championshipWon: standing.championship_won,
      engineManufacturerName: standing.engineManufacturer?.name ?? "—",
    };
  }

  private static totals(season: Records["seasonConstructor"]): ConstructorSeasonView["totals"] {
    if (!season) return null;
    return {
      raceEntries: season.total_race_entries,
      raceStarts: season.total_race_starts,
      wins: season.total_race_wins,
      oneTwoFinishes: season.total_1_and_2_finishes,
      podiums: season.total_podiums,
      podiumRaces: season.total_podium_races,
      polePositions: season.total_pole_positions,
      fastestLaps: season.total_fastest_laps,
      points: pointsToNumber(season.total_points),
      sprintRaceStarts: season.total_sprint_race_starts,
      sprintRaceWins: season.total_sprint_race_wins,
      bestStartingGridPosition: season.best_starting_grid_position,
      bestRaceResult: season.best_race_result,
    };
  }

  /** Entrant registrations, chassis, engines and tyres used that season. */
  private static equipment(records: Records) {
    return {
      entrantRegistrations: records.entrantConstructors
        .filter((entry) => joined(entry, "entrant", "engineManufacturer"))
        .map((entry) => ({
          entrantId: entry.entrant_id,
          entrantName: entry.entrant.name,
          entrantCountry: entry.entrantCountry,
          engineManufacturerId: entry.engine_manufacturer_id,
          engineManufacturerName: entry.engineManufacturer.name,
        })),
      chassis: records.entrantChassis
        .filter((entry) => joined(entry, "chassis", "entrant", "engineManufacturer"))
        .map((entry) => ({
          entrantName: entry.entrant.name,
          chassisName: entry.chassis.name,
          chassisFullName: entry.chassis.full_name,
          engineManufacturerName: entry.engineManufacturer.name,
        })),
      engines: records.entrantEngines
        .filter((entry) => joined(entry, "engine", "entrant", "engineManufacturer"))
        .map((entry) => ({
          entrantName: entry.entrant.name,
          engineName: entry.engine.name,
          engineFullName: entry.engine.full_name,
          engineManufacturerName: entry.engineManufacturer.name,
          capacity: decimalToNumber(entry.engine.capacity),
          configuration: entry.engine.configuration,
          aspiration: entry.engine.aspiration,
        })),
      tyres: records.entrantTyres
        .filter((entry) => joined(entry, "tyreManufacturer", "entrant", "engineManufacturer"))
        .map((entry) => ({
          entrantName: entry.entrant.name,
          tyreManufacturerName: entry.tyreManufacturer.name,
          engineManufacturerName: entry.engineManufacturer.name,
        })),
    };
  }

  private static lineup(records: Records, portraits: PortraitMap, year: number): ConstructorSeasonView["lineup"] {
    return records.entrantDrivers
      .filter((entry) => joined(entry, "driver", "entrant", "engineManufacturer"))
      .map((entry) => ({
        driverId: entry.driver_id,
        driverName: entry.driver.full_name,
        ...nationality(entry.driver),
        portraitUrl: portraits.url(entry.driver_id, year),
        entrantName: entry.entrant.name,
        engineManufacturerName: entry.engineManufacturer.name,
        rounds: entry.rounds,
        roundsText: entry.rounds_text,
        testDriver: entry.test_driver,
      }));
  }

  private static progression(records: Records): ConstructorSeasonView["championshipProgression"] {
    return records.raceStandings
      .filter((row) => joined(row, "race", "engineManufacturer"))
      .map((row) => ({
        ...raceIdentity(row.race),
        position: row.position_text,
        positionNumber: row.position_number,
        points: pointsToNumber(row.points),
        championshipWon: row.championship_won,
        engineManufacturerName: row.engineManufacturer.name,
      }));
  }

  private static races(records: Records, portraits: PortraitMap, year: number): ConstructorSeasonView["races"] {
    return records.raceResults
      .filter((result) => joined(result, "race", "driver", "engineManufacturer", "tyreManufacturer"))
      .map((result) => ({
        ...raceIdentity(result.race),
        driverId: result.driver_id,
        driverName: result.driver.full_name,
        ...nationality(result.driver),
        portraitUrl: portraits.url(result.driver_id, year),
        gridPosition: result.race_grid_position_text,
        finishPosition: result.position_text,
        finishNumber: result.position_number,
        points: racePointsToNumber(result.race_points),
        pole: result.race_pole_position ?? false,
        fastestLap: result.race_fastest_lap ?? false,
        retired: isRetirement(result.position_text, result.race_reason_retired),
        retirementReason: result.race_reason_retired,
        tyreManufacturerName: result.tyreManufacturer.name,
        engineManufacturerName: result.engineManufacturer.name,
      }))
      .sort((a, b) => a.round - b.round);
  }
}
