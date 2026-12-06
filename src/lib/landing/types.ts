export type ArchiveFigures = {
  seasons: number;
  races: number;
  drivers: number;
  constructors: number;
  circuits: number;
  laps: number;
};

export type DecadeFacts = {
  decade: number;
  firstYear: number;
  lastYear: number;
  races: number;
  /** Driver with the most race wins in the decade. */
  topWinner: { id: string; name: string; wins: number } | null;
  /** Driver with the most titles in the decade. */
  topChampion: { id: string; name: string; titles: number } | null;
  circuits: number;
};

export type LandingData = { figures: ArchiveFigures; decades: DecadeFacts[] };
