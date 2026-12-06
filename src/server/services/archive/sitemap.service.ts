import "server-only";
import type { ArchiveStatsRepository } from "@/server/repositories/archive-stats.repository";

/** Pages that exist once, outside any entity. */
const STATIC_PATHS = ["", "/circuit", "/records", "/playground", "/points", "/credits"];

export class SitemapService {
  private readonly stats: ArchiveStatsRepository;

  constructor(stats: ArchiveStatsRepository) {
    this.stats = stats;
  }

  /** Every public archive path, without the locale prefix. */
  async getPaths(now = new Date()): Promise<string[]> {
    const ids = await this.stats.sitemapIds(now);
    return [
      ...STATIC_PATHS,
      ...ids.seasons.map((year) => `/grid/${year}`),
      ...ids.races.map(({ year, round }) => `/race/${year}/${round}`),
      ...ids.drivers.map((id) => `/driver/${id}`),
      ...ids.constructors.map((id) => `/constructor/${id}`),
      ...ids.circuits.map((id) => `/circuit/${id}`),
    ];
  }
}
