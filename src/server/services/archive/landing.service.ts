import "server-only";
import { DECADES } from "@/lib/cinema/stills";
import type { DecadeFacts, LandingData } from "@/lib/landing/types";
import type { ArchiveStatsRepository } from "@/server/repositories/archive-stats.repository";

type Leader = { id: string; name: string; count: number };

/** Archive-wide figures and one fact card per decade for the landing page. */
export class LandingService {
  private readonly stats: ArchiveStatsRepository;

  constructor(stats: ArchiveStatsRepository) {
    this.stats = stats;
  }

  async getLandingData(now = new Date()): Promise<LandingData> {
    const [figures, facts] = await Promise.all([this.stats.figures(now), this.stats.decadeFacts(now)]);
    const yearByRace = new Map(facts.races.map((race) => [race.id, race.year]));
    const leader = (counts: Map<string, number>): Leader | null => {
      const best = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
      return best ? { id: best[0], name: facts.driverNames.get(best[0]) ?? best[0], count: best[1] } : null;
    };

    const decades = DECADES.map((decade): DecadeFacts => {
      const inDecade = (year: number | undefined) => year !== undefined && year >= decade && year < decade + 10;
      const races = facts.races.filter((race) => inDecade(race.year));
      const wins = new Map<string, number>();
      for (const w of facts.winners) if (inDecade(yearByRace.get(w.race_id))) wins.set(w.driver_id, (wins.get(w.driver_id) ?? 0) + 1);
      const titles = new Map<string, number>();
      for (const c of facts.champions) if (inDecade(c.year)) titles.set(c.driver_id, (titles.get(c.driver_id) ?? 0) + 1);
      const years = races.map((race) => race.year);
      const topWinner = leader(wins);
      const topChampion = leader(titles);
      return {
        decade,
        firstYear: years.length ? Math.min(...years) : decade,
        lastYear: years.length ? Math.max(...years) : decade + 9,
        races: races.length,
        circuits: new Set(races.map((race) => race.circuit_id)).size,
        topWinner: topWinner ? { id: topWinner.id, name: topWinner.name, wins: topWinner.count } : null,
        topChampion: topChampion ? { id: topChampion.id, name: topChampion.name, titles: topChampion.count } : null,
      };
    });

    return { figures, decades };
  }
}
