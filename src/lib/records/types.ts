import type { TeamInfo } from "@/lib/grid/types";
import type { RaceDriverRef } from "@/lib/race/types";
import type { CalendarAge } from "./age";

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
