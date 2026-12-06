import type { TeamInfo } from "@/lib/grid/types";
import type { RaceDriverRef } from "@/lib/race/types";

export type CircuitSummary = {
  id: string;
  name: string;
  placeName: string;
  countryAlpha2: string | null;
  countryName: string | null;
  continentName: string | null;
  type: string;
  totalRacesHeld: number;
  firstYear: number | null;
  lastYear: number | null;
};

export type CircuitLayout = {
  id: string;
  length: number;
  turns: number;
  /** Seasons in which a championship race used this layout. */
  years: number[];
};

export type CircuitRaceRow = {
  year: number;
  round: number;
  grandPrixName: string;
  layoutId: string;
  winner: RaceDriverRef | null;
  winnerTeam: TeamInfo | null;
  poleSitter: RaceDriverRef | null;
  fastestLap: RaceDriverRef | null;
};

export type CircuitLeader<T> = { entity: T; count: number };

export type CircuitProfile = CircuitSummary & {
  fullName: string;
  previousNames: string | null;
  direction: string;
  latitude: number;
  longitude: number;
  length: number;
  turns: number;
  layouts: CircuitLayout[];
  races: CircuitRaceRow[];
  topDriverWins: CircuitLeader<RaceDriverRef>[];
  topDriverPoles: CircuitLeader<RaceDriverRef>[];
  topTeamWins: CircuitLeader<TeamInfo>[];
};

export type CircuitSearchHit = {
  id: string;
  name: string;
  placeName: string;
  countryAlpha2: string | null;
  countryName: string | null;
  totalRacesHeld: number;
};

export type CircuitGeometry = { coordinates: Array<[number, number]>; lengthM: number | null };
