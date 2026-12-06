import "server-only";
import { Repository, uniqueIds } from "./repository";

/** Counts and per-race facts for the landing page. */
export class ArchiveStatsRepository extends Repository {
  async figures(now: Date) {
    const [seasons, races, drivers, constructors, circuits, laps] = await Promise.all([
      this.db.season.count(),
      this.db.race.count({ where: { date: { lte: now } } }),
      this.db.driver.count(),
      this.db["constructor"].count(),
      this.db.circuit.count(),
      // The lap table lives in the f1lab schema and may be missing on a fresh database.
      this.db.lap_time.count({ where: { session: "R" } }).catch(() => 0),
    ]);
    return { seasons, races, drivers, constructors, circuits, laps };
  }

  /** Races held so far, every race winner and every drivers' champion. */
  async decadeFacts(now: Date) {
    const [races, winners, champions] = await Promise.all([
      this.db.race.findMany({ where: { date: { lte: now } }, select: { id: true, year: true, circuit_id: true } }),
      this.db.race_data.findMany({ where: { type: "RACE_RESULT", position_number: 1 } }),
      this.db.season_driver_standing.findMany({ where: { position_number: 1 }, select: { year: true, driver_id: true } }),
    ]);
    const drivers = await this.db.driver.findMany({
      where: { id: { in: uniqueIds([...winners, ...champions].map((row) => row.driver_id)) } },
      select: { id: true, name: true },
    });
    return { races, winners, champions, driverNames: new Map(drivers.map((d) => [d.id, d.name])) };
  }

  /** Every public entity id, for the sitemap. */
  async sitemapIds(now: Date) {
    const [seasons, races, drivers, constructors, circuits] = await Promise.all([
      this.db.season.findMany({ select: { year: true } }),
      this.db.race.findMany({ where: { date: { lte: now } }, select: { year: true, round: true } }),
      this.db.driver.findMany({ select: { id: true } }),
      this.db["constructor"].findMany(),
      this.db.circuit.findMany({ select: { id: true } }),
    ]);
    return {
      seasons: seasons.map((s) => s.year),
      races: races.map((r) => ({ year: r.year, round: r.round })),
      drivers: drivers.map((d) => d.id),
      constructors: constructors.map((c) => c.id),
      circuits: circuits.map((c) => c.id),
    };
  }
}
