import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { DECADES } from "@/lib/cinema/stills";
import { prisma } from "@/lib/prisma";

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

export async function getLandingData(): Promise<LandingData> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, CACHE_TAGS.laps);
  const now = new Date();
  const [seasons, races, drivers, constructors, circuits, laps, raceRows, winners, champions] = await Promise.all([
    prisma.season.count(),
    prisma.race.count({ where: { date: { lte: now } } }),
    prisma.driver.count(),
    prisma["constructor"].count(),
    prisma.circuit.count(),
    prisma.lap_time.count({ where: { session: "R" } }).catch(() => 0),
    prisma.race.findMany({ where: { date: { lte: now } }, select: { id: true, year: true, circuit_id: true } }),
    prisma.race_data.findMany({ where: { type: "RACE_RESULT", position_number: 1 } }),
    prisma.season_driver_standing.findMany({ where: { position_number: 1 }, select: { year: true, driver_id: true } }),
  ]);

  const yearByRace = new Map(raceRows.map((r) => [r.id, r.year]));
  const driverIds = new Set([...winners.map((w) => w.driver_id), ...champions.map((c) => c.driver_id)]);
  const names = new Map(
    (await prisma.driver.findMany({ where: { id: { in: [...driverIds] } }, select: { id: true, name: true } })).map((d) => [d.id, d.name]),
  );
  const top = (counts: Map<string, number>) => {
    const best = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    return best ? { id: best[0], name: names.get(best[0]) ?? best[0], count: best[1] } : null;
  };

  const decades = DECADES.map((decade) => {
    const inDecade = (year: number | undefined) => year !== undefined && year >= decade && year < decade + 10;
    const decadeRaces = raceRows.filter((r) => inDecade(r.year));
    const winCounts = new Map<string, number>();
    for (const w of winners) if (inDecade(yearByRace.get(w.race_id))) winCounts.set(w.driver_id, (winCounts.get(w.driver_id) ?? 0) + 1);
    const titleCounts = new Map<string, number>();
    for (const c of champions) if (inDecade(c.year)) titleCounts.set(c.driver_id, (titleCounts.get(c.driver_id) ?? 0) + 1);
    const years = decadeRaces.map((r) => r.year);
    const w = top(winCounts);
    const c = top(titleCounts);
    return {
      decade,
      firstYear: years.length ? Math.min(...years) : decade,
      lastYear: years.length ? Math.max(...years) : decade + 9,
      races: decadeRaces.length,
      circuits: new Set(decadeRaces.map((r) => r.circuit_id)).size,
      topWinner: w ? { id: w.id, name: w.name, wins: w.count } : null,
      topChampion: c ? { id: c.id, name: c.name, titles: c.count } : null,
    };
  });

  return { figures: { seasons, races, drivers, constructors, circuits, laps }, decades };
}
