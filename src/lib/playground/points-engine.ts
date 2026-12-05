/** What-if championship calculator. Pure functions, no I/O. */

export type ResultRow = {
  raceId: number;
  round: number;
  session: "race" | "sprint";
  driverId: string;
  constructorId: string;
  /** Classified position; null when not classified. */
  position: number | null;
  fastestLap: boolean;
};

export type PointsSystem = {
  race: number[];
  sprint: number[];
  /** Points for the fastest lap, or 0. */
  fastestLap: number;
  /** Fastest-lap point only when finishing in this position or better (null = any finisher). */
  fastestLapMaxPosition: number | null;
  /** Count only each driver's best N race results (sprints always count). Null = every result. */
  bestResults: number | null;
};

export const POINTS_PRESETS = {
  "1950": { race: [8, 6, 4, 3, 2], sprint: [], fastestLap: 1, fastestLapMaxPosition: null, bestResults: null },
  "1960": { race: [8, 6, 4, 3, 2, 1], sprint: [], fastestLap: 0, fastestLapMaxPosition: null, bestResults: null },
  "1961": { race: [9, 6, 4, 3, 2, 1], sprint: [], fastestLap: 0, fastestLapMaxPosition: null, bestResults: null },
  "1991": { race: [10, 6, 4, 3, 2, 1], sprint: [], fastestLap: 0, fastestLapMaxPosition: null, bestResults: null },
  "2003": { race: [10, 8, 6, 5, 4, 3, 2, 1], sprint: [], fastestLap: 0, fastestLapMaxPosition: null, bestResults: null },
  "2010": { race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprint: [], fastestLap: 0, fastestLapMaxPosition: null, bestResults: null },
  "2019": { race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprint: [], fastestLap: 1, fastestLapMaxPosition: 10, bestResults: null },
  "2022": { race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprint: [8, 7, 6, 5, 4, 3, 2, 1], fastestLap: 1, fastestLapMaxPosition: 10, bestResults: null },
  "2025": { race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprint: [8, 7, 6, 5, 4, 3, 2, 1], fastestLap: 0, fastestLapMaxPosition: null, bestResults: null },
} as const satisfies Record<string, PointsSystem>;

export type PresetId = keyof typeof POINTS_PRESETS;

export type StandingEntry = {
  id: string;
  points: number;
  /** Points from results that were dropped by the best-N rule. */
  dropped: number;
  wins: number;
  /** Count of finishes in each position (index 0 = wins), used for count-back ties. */
  finishes: number[];
  position: number;
};

function award(system: PointsSystem, row: ResultRow): number {
  const table = row.session === "race" ? system.race : system.sprint;
  let points = row.position !== null && row.position >= 1 ? (table[row.position - 1] ?? 0) : 0;
  if (
    row.session === "race" &&
    row.fastestLap &&
    system.fastestLap > 0 &&
    row.position !== null &&
    (system.fastestLapMaxPosition === null || row.position <= system.fastestLapMaxPosition)
  ) {
    points += system.fastestLap;
  }
  return points;
}

/** Highest points first, then count-back on wins, seconds, thirds... 0 means a true tie. */
function compareScore(a: StandingEntry, b: StandingEntry) {
  if (b.points !== a.points) return b.points - a.points;
  const length = Math.max(a.finishes.length, b.finishes.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (b.finishes[i] ?? 0) - (a.finishes[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function rank(entries: StandingEntry[]) {
  entries.sort((a, b) => compareScore(a, b) || a.id.localeCompare(b.id));
  entries.forEach((entry, index) => {
    const previous = entries[index - 1];
    entry.position = previous && compareScore(previous, entry) === 0 ? previous.position : index + 1;
  });
  return entries;
}

export function driverStandings(rows: readonly ResultRow[], system: PointsSystem): StandingEntry[] {
  const byDriver = new Map<string, { race: number[]; sprint: number; finishes: number[]; wins: number }>();
  for (const row of rows) {
    if (row.session === "sprint" && system.sprint.length === 0) continue;
    const entry = byDriver.get(row.driverId) ?? { race: [], sprint: 0, finishes: [], wins: 0 };
    const points = award(system, row);
    if (row.session === "race") {
      entry.race.push(points);
      if (row.position !== null && row.position >= 1) {
        entry.finishes[row.position - 1] = (entry.finishes[row.position - 1] ?? 0) + 1;
        if (row.position === 1) entry.wins += 1;
      }
    } else {
      entry.sprint += points;
    }
    byDriver.set(row.driverId, entry);
  }

  const entries: StandingEntry[] = [...byDriver].map(([id, e]) => {
    const sorted = [...e.race].sort((a, b) => b - a);
    const kept = system.bestResults === null ? sorted : sorted.slice(0, system.bestResults);
    const keptTotal = kept.reduce((sum, p) => sum + p, 0);
    const allTotal = sorted.reduce((sum, p) => sum + p, 0);
    return {
      id,
      points: keptTotal + e.sprint,
      dropped: allTotal - keptTotal,
      wins: e.wins,
      finishes: Array.from(e.finishes, (n) => n ?? 0),
      position: 0,
    };
  });
  return rank(entries);
}

/** Constructors score every car's points (no dropped results). */
export function constructorStandings(rows: readonly ResultRow[], system: PointsSystem): StandingEntry[] {
  const byTeam = new Map<string, StandingEntry>();
  for (const row of rows) {
    if (row.session === "sprint" && system.sprint.length === 0) continue;
    const entry = byTeam.get(row.constructorId) ?? { id: row.constructorId, points: 0, dropped: 0, wins: 0, finishes: [], position: 0 };
    entry.points += award(system, row);
    if (row.session === "race" && row.position !== null && row.position >= 1) {
      entry.finishes[row.position - 1] = (entry.finishes[row.position - 1] ?? 0) + 1;
      if (row.position === 1) entry.wins += 1;
    }
    byTeam.set(row.constructorId, entry);
  }
  return rank([...byTeam.values()].map((e) => ({ ...e, finishes: Array.from(e.finishes, (n) => n ?? 0) })));
}

/** Parses "25,18,15" into a points table. Invalid entries become 0; at most 40 positions. */
export function parsePointsList(value: string): number[] {
  return value
    .split(/[\s,،]+/)
    .filter(Boolean)
    .slice(0, 40)
    .map((part) => {
      const n = Number(part);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
}
