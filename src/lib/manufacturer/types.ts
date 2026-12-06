import type { TeamInfo } from "@/lib/grid/types";

export type ManufacturerKind = "engine" | "tyre";

export type ManufacturerTotals = {
  championshipWins: number | null;
  raceStarts: number;
  raceWins: number;
  podiums: number;
  polePositions: number;
  fastestLaps: number;
  points: number | null;
};

export type ManufacturerSeason = {
  year: number;
  position: string | null;
  raceStarts: number;
  raceWins: number;
  podiums: number;
  polePositions: number;
  points: number | null;
  teams: TeamInfo[];
};

export type ManufacturerProfile = {
  kind: ManufacturerKind;
  id: string;
  name: string;
  countryAlpha2: string | null;
  countryName: string | null;
  totals: ManufacturerTotals;
  seasons: ManufacturerSeason[];
};
