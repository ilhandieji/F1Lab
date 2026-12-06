import "server-only";
import { pointsToNumber } from "@/lib/format/decimal";
import type { TeamInfo } from "@/lib/grid/types";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type {
  FastestLapRow,
  GridRow,
  PracticeSession,
  QualifyingRow,
  RaceDriverRef,
  RaceResultRow,
  RaceWeekend,
  ScheduledSession,
  SessionKind,
  TimedRow,
} from "@/lib/race/types";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { RaceRepository, RaceWeekendRecords } from "@/server/repositories/race.repository";

type DataRow = RaceWeekendRecords["rows"][number];
type Country = { alpha2: string | null; name: string | null };

const PRACTICE_KINDS = [
  "FREE_PRACTICE_1",
  "FREE_PRACTICE_2",
  "FREE_PRACTICE_3",
  "FREE_PRACTICE_4",
  "WARMING_UP",
] as const satisfies readonly SessionKind[];

const EXTRA_QUALIFYING_KINDS = [
  "PRE_QUALIFYING",
  "QUALIFYING_1",
  "QUALIFYING_2",
  "SPRINT_QUALIFYING",
] as const satisfies readonly SessionKind[];

function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toNumber(value: unknown): number {
  return value === null || value === undefined ? 0 : pointsToNumber(value);
}

/** Turns one race weekend's records into the race page view. */
class RaceWeekendBuilder {
  private readonly records: RaceWeekendRecords;
  private readonly countries = new Map<string, Country>();
  private readonly teams = new Map<string, TeamInfo>();
  private readonly byType = new Map<string, DataRow[]>();

  constructor(records: RaceWeekendRecords) {
    this.records = records;
    for (const country of records.countries.values()) {
      this.countries.set(country.id, { alpha2: country.alpha2_code, name: country.name });
    }
    for (const row of records.rows) {
      const list = this.byType.get(row.type) ?? [];
      list.push(row);
      this.byType.set(row.type, list);
    }
  }

  assemble(): RaceWeekend {
    const { race, previous, next } = this.records;
    const circuitCountry = this.countries.get(race.circuit.country_id);

    return {
      id: race.id,
      year: race.year,
      round: race.round,
      roundsInSeason: this.records.roundsInSeason,
      grandPrixId: race.grand_prix_id,
      grandPrixName: grandPrixDisplayName(race),
      officialName: race.official_name,
      date: isoDate(race.date),
      time: race.time,
      laps: race.laps,
      scheduledLaps: race.scheduled_laps,
      distance: toNumber(race.distance),
      driversChampionshipDecider: race.drivers_championship_decider,
      constructorsChampionshipDecider: race.constructors_championship_decider,
      circuit: {
        id: race.circuit.id,
        name: race.circuit.name,
        placeName: race.circuit.place_name,
        countryAlpha2: circuitCountry?.alpha2 ?? null,
        countryName: circuitCountry?.name ?? null,
        type: race.circuit_type,
        direction: race.direction,
        layoutId: race.circuit_layout_id,
        courseLength: toNumber(race.course_length),
        turns: race.turns,
      },
      schedule: this.schedule(),
      previous: previous
        ? { year: previous.year, round: previous.round, grandPrixName: grandPrixDisplayName(previous) }
        : null,
      next: next ? { year: next.year, round: next.round, grandPrixName: grandPrixDisplayName(next) } : null,
      results: this.rows("RACE_RESULT").map((row) => this.resultRow(row)),
      sprint: this.rows("SPRINT_RACE_RESULT").map((row) => this.resultRow(row)),
      qualifying: this.rows("QUALIFYING_RESULT").map((row) => this.qualifyingRow(row)),
      extraQualifying: this.sessions(EXTRA_QUALIFYING_KINDS),
      startingGrid: this.rows("STARTING_GRID_POSITION").map((row) => this.gridRow(row)),
      sprintGrid: this.rows("SPRINT_STARTING_GRID_POSITION").map((row) => this.gridRow(row)),
      practice: this.sessions(PRACTICE_KINDS),
      pitStops: this.rows("PIT_STOP")
        .map((row) => ({
          carNumber: row.driver_number,
          driver: this.driver(row.driver_id),
          team: this.team(row.constructor_id),
          stop: row.pit_stop_stop ?? 0,
          lap: row.pit_stop_lap,
          duration: row.pit_stop_time,
          durationMillis: row.pit_stop_time_millis,
        }))
        .sort((a, b) => (a.lap ?? 0) - (b.lap ?? 0) || a.stop - b.stop),
      fastestLaps: this.rows("FASTEST_LAP").map((row) => this.fastestLapRow(row)),
      driverOfTheDay: this.rows("DRIVER_OF_THE_DAY_RESULT").map((row) => ({
        ...this.base(row),
        percentage: row.driver_of_the_day_percentage === null ? null : toNumber(row.driver_of_the_day_percentage),
      })),
      driverStandings: this.records.driverStandings.map((row) => ({
        position: row.position_text,
        points: toNumber(row.points),
        positionsGained: row.positions_gained,
        championshipWon: row.championship_won,
        driver: this.driver(row.driver_id),
      })),
      constructorStandings: this.records.constructorStandings.map((row) => ({
        position: row.position_text,
        points: toNumber(row.points),
        positionsGained: row.positions_gained,
        championshipWon: row.championship_won,
        team: this.team(row.constructor_id),
      })),
    };
  }

  private rows(type: string): DataRow[] {
    return this.byType.get(type) ?? [];
  }

  private sessions(kinds: readonly SessionKind[]): PracticeSession[] {
    return kinds
      .map((kind) => ({ kind, rows: this.rows(`${kind}_RESULT`).map((row) => this.timedRow(row)) }))
      .filter((session) => session.rows.length > 0);
  }

  private schedule(): ScheduledSession[] {
    const race = this.records.race;
    const entries: Array<[SessionKind, Date | null, string | null]> = [
      ["PRE_QUALIFYING", race.pre_qualifying_date, race.pre_qualifying_time],
      ["FREE_PRACTICE_1", race.free_practice_1_date, race.free_practice_1_time],
      ["FREE_PRACTICE_2", race.free_practice_2_date, race.free_practice_2_time],
      ["FREE_PRACTICE_3", race.free_practice_3_date, race.free_practice_3_time],
      ["FREE_PRACTICE_4", race.free_practice_4_date, race.free_practice_4_time],
      ["QUALIFYING_1", race.qualifying_1_date, race.qualifying_1_time],
      ["QUALIFYING_2", race.qualifying_2_date, race.qualifying_2_time],
      ["SPRINT_QUALIFYING", race.sprint_qualifying_date, race.sprint_qualifying_time],
      ["QUALIFYING", race.qualifying_date, race.qualifying_time],
      ["SPRINT_RACE", race.sprint_race_date, race.sprint_race_time],
      ["WARMING_UP", race.warming_up_date, race.warming_up_time],
      ["RACE", race.date, race.time],
    ];
    return entries
      .filter((entry): entry is [SessionKind, Date, string | null] => entry[1] !== null)
      .map(([kind, date, time]) => ({ kind, date: isoDate(date), time }))
      .sort((a, b) => `${a.date} ${a.time ?? ""}`.localeCompare(`${b.date} ${b.time ?? ""}`));
  }

  private driver(driverId: string): RaceDriverRef {
    const driver = this.records.drivers.get(driverId);
    const country = driver ? this.countries.get(driver.nationality_country_id) : undefined;
    return {
      id: driverId,
      name: driver?.name ?? driverId,
      abbreviation: driver?.abbreviation ?? "",
      nationalityAlpha2: country?.alpha2 ?? null,
      nationalityName: country?.name ?? null,
    };
  }

  private team(constructorId: string): TeamInfo {
    const existing = this.teams.get(constructorId);
    if (existing) return existing;
    const logo = getTeamLogo(constructorId, this.records.race.year);
    const team: TeamInfo = {
      id: constructorId,
      name: this.records.constructorNames.get(constructorId) ?? constructorId,
      logoPath: logo?.src ?? null,
      lightLogo: logo?.light ?? false,
    };
    this.teams.set(team.id, team);
    return team;
  }

  private base(row: DataRow) {
    return {
      position: row.position_text,
      positionNumber: row.position_number,
      carNumber: row.driver_number,
      driver: this.driver(row.driver_id),
      team: this.team(row.constructor_id),
    };
  }

  private resultRow(row: DataRow): RaceResultRow {
    return {
      ...this.base(row),
      laps: row.race_laps,
      time: row.race_time,
      gap: row.race_gap ?? (row.race_gap_laps ? `+${row.race_gap_laps}L` : null),
      retiredReason: row.race_reason_retired,
      points: toNumber(row.race_points),
      grid: row.race_grid_position_text,
      positionsGained: row.race_positions_gained,
      pitStops: row.race_pit_stops,
      pole: row.race_pole_position ?? false,
      fastestLap: row.race_fastest_lap ?? false,
      driverOfTheDay: row.race_driver_of_the_day ?? false,
      grandSlam: row.race_grand_slam ?? false,
      timePenalty: row.race_time_penalty,
    };
  }

  private timedRow(row: DataRow): TimedRow {
    return {
      ...this.base(row),
      time: row.practice_time ?? row.qualifying_time,
      gap: row.practice_gap ?? row.qualifying_gap,
      laps: row.practice_laps ?? row.qualifying_laps,
    };
  }

  private qualifyingRow(row: DataRow): QualifyingRow {
    return {
      ...this.base(row),
      time: row.qualifying_time,
      gap: row.qualifying_gap,
      laps: row.qualifying_laps,
      q1: row.qualifying_q1,
      q2: row.qualifying_q2,
      q3: row.qualifying_q3,
    };
  }

  private gridRow(row: DataRow): GridRow {
    return {
      ...this.base(row),
      qualifyingPosition: row.starting_grid_position_qualification_position_text,
      penalty: row.starting_grid_position_grid_penalty,
      time: row.starting_grid_position_time,
    };
  }

  private fastestLapRow(row: DataRow): FastestLapRow {
    return {
      ...this.base(row),
      lap: row.fastest_lap_lap,
      time: row.fastest_lap_time,
      gap: row.fastest_lap_gap,
    };
  }
}

/** Race weekend pages: every session of one Grand Prix. */
export class RaceWeekendService {
  private readonly races: RaceRepository;

  constructor(races: RaceRepository) {
    this.races = races;
  }

  /** The weekend view, or null when the season has no such round. */
  async getWeekend(year: number, round: number): Promise<RaceWeekend | null> {
    const records = await this.races.findWeekend(year, round);
    return records ? new RaceWeekendBuilder(records).assemble() : null;
  }
}
