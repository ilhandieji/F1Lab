import type { NeutralisationPeriod } from "./neutralisation";
import type { TeamInfo } from "@/lib/grid/types";

export const RACE_TABS = [
  { id: "results" },
  { id: "sprint" },
  { id: "qualifying" },
  { id: "grid" },
  { id: "practice" },
  { id: "pitstops" },
  { id: "fastest" },
  { id: "laps" },
  { id: "strategy" },
  { id: "standings" },
] as const;

export type RaceTabId = (typeof RACE_TABS)[number]["id"];

export function isRaceTabId(value: string | null | undefined): value is RaceTabId {
  return RACE_TABS.some((tab) => tab.id === value);
}

export type RaceDriverRef = {
  id: string;
  name: string;
  abbreviation: string;
  nationalityAlpha2: string | null;
  nationalityName: string | null;
};

type SessionRowBase = {
  position: string;
  positionNumber: number | null;
  carNumber: string;
  driver: RaceDriverRef;
  team: TeamInfo;
};

export type RaceResultRow = SessionRowBase & {
  laps: number | null;
  time: string | null;
  gap: string | null;
  retiredReason: string | null;
  points: number;
  grid: string | null;
  positionsGained: number | null;
  pitStops: number | null;
  pole: boolean;
  fastestLap: boolean;
  driverOfTheDay: boolean;
  grandSlam: boolean;
  timePenalty: string | null;
};

export type TimedRow = SessionRowBase & {
  time: string | null;
  gap: string | null;
  laps: number | null;
};

export type QualifyingRow = TimedRow & {
  q1: string | null;
  q2: string | null;
  q3: string | null;
};

export type GridRow = SessionRowBase & {
  qualifyingPosition: string | null;
  penalty: string | null;
  time: string | null;
};

export type PitStopRow = Omit<SessionRowBase, "position" | "positionNumber"> & {
  stop: number;
  lap: number | null;
  duration: string | null;
  durationMillis: number | null;
};

export type FastestLapRow = SessionRowBase & {
  lap: number | null;
  time: string | null;
  gap: string | null;
};

export type DriverOfTheDayRow = SessionRowBase & {
  percentage: number | null;
};

export type StandingRow = {
  position: string;
  points: number;
  positionsGained: number | null;
  championshipWon: boolean;
};

export type DriverStandingRow = StandingRow & { driver: RaceDriverRef };
export type ConstructorStandingRow = StandingRow & { team: TeamInfo };

export type SessionKind =
  | "PRE_QUALIFYING"
  | "FREE_PRACTICE_1"
  | "FREE_PRACTICE_2"
  | "FREE_PRACTICE_3"
  | "FREE_PRACTICE_4"
  | "QUALIFYING_1"
  | "QUALIFYING_2"
  | "QUALIFYING"
  | "SPRINT_QUALIFYING"
  | "SPRINT_RACE"
  | "WARMING_UP"
  | "RACE";

export type ScheduledSession = {
  kind: SessionKind;
  date: string;
  time: string | null;
};

export type RaceNeighbour = {
  year: number;
  round: number;
  grandPrixName: string;
};

export type RaceCircuitInfo = {
  id: string;
  name: string;
  placeName: string;
  countryAlpha2: string | null;
  countryName: string | null;
  type: string;
  direction: string;
  layoutId: string;
  courseLength: number;
  turns: number;
};

export type PracticeSession = {
  kind: SessionKind;
  rows: TimedRow[];
};

export type RaceWeekend = {
  id: number;
  year: number;
  round: number;
  roundsInSeason: number;
  grandPrixId: string;
  grandPrixName: string;
  officialName: string;
  date: string;
  time: string | null;
  laps: number;
  scheduledLaps: number | null;
  distance: number;
  driversChampionshipDecider: boolean;
  constructorsChampionshipDecider: boolean;
  circuit: RaceCircuitInfo;
  schedule: ScheduledSession[];
  previous: RaceNeighbour | null;
  next: RaceNeighbour | null;
  results: RaceResultRow[];
  sprint: RaceResultRow[];
  qualifying: QualifyingRow[];
  /** Older two-day qualifying (Q1 day / Q2 day), sprint shootout and pre-qualifying. */
  extraQualifying: PracticeSession[];
  startingGrid: GridRow[];
  sprintGrid: GridRow[];
  practice: PracticeSession[];
  pitStops: PitStopRow[];
  fastestLaps: FastestLapRow[];
  driverOfTheDay: DriverOfTheDayRow[];
  driverStandings: DriverStandingRow[];
  constructorStandings: ConstructorStandingRow[];
};

/** Tabs that have data for this race, in display order. */
export function availableRaceTabs(
  race: RaceWeekend,
  lapData: { laps: boolean; stints: boolean } = { laps: false, stints: false },
): RaceTabId[] {
  const has: Record<RaceTabId, boolean> = {
    results: true,
    sprint: race.sprint.length > 0,
    qualifying: race.qualifying.length > 0 || race.extraQualifying.length > 0,
    grid: race.startingGrid.length > 0 || race.sprintGrid.length > 0,
    practice: race.practice.length > 0,
    pitstops: race.pitStops.length > 0,
    fastest: race.fastestLaps.length > 0,
    laps: lapData.laps,
    strategy: lapData.stints,
    standings: race.driverStandings.length > 0 || race.constructorStandings.length > 0,
  };
  return RACE_TABS.map((tab) => tab.id).filter((id) => has[id]);
}

export type LapSeries = {
  driver: RaceDriverRef;
  finishOrder: number;
  /** Index i is lap i + 1. */
  positions: Array<number | null>;
  lapTimesMs: Array<number | null>;
  pitOutLaps: number[];
};

export type StintBar = { compound: string | null; fromLap: number; toLap: number; tyreAge: number | null };

export type RaceLapData = {
  session: string;
  totalLaps: number;
  series: LapSeries[];
  neutralisations: NeutralisationPeriod[];
  stints: Array<{ driver: RaceDriverRef; finishOrder: number; bars: StintBar[] }>;
};

export type RaceWeather = {
  source: "openf1" | "open-meteo";
  airTempC: number | null;
  trackTempC: number | null;
  humidityPct: number | null;
  windKmh: number | null;
  precipitationMm: number | null;
  rainfall: boolean | null;
  weatherCode: number | null;
};
