import "server-only";
import type { DriverSearchHit } from "@/lib/driver/types";
import type { RankableName } from "@/lib/search/name-query";
import type { DriverRepository, DriverSearchCandidate } from "@/server/repositories/driver.repository";
import type { PortraitRepository } from "@/server/repositories/portrait.repository";
import { EntitySearch } from "./entity-search";

export class DriverSearch extends EntitySearch<DriverSearchCandidate, DriverSearchHit> {
  private readonly drivers: DriverRepository;
  private readonly portraits: PortraitRepository;

  constructor(drivers: DriverRepository, portraits: PortraitRepository) {
    super();
    this.drivers = drivers;
    this.portraits = portraits;
  }

  protected override candidates(query: string, tokens: readonly string[], limits: { preferred: number; broad: number }) {
    return this.drivers.searchCandidates(query, tokens, limits);
  }

  protected override rankable(row: DriverSearchCandidate): RankableName {
    return {
      name: row.name,
      fullName: row.full_name,
      firstName: row.first_name,
      lastName: row.last_name,
      abbreviation: row.abbreviation,
      championshipWins: row.total_championship_wins,
    };
  }

  protected override async toHits(rows: DriverSearchCandidate[]): Promise<DriverSearchHit[]> {
    const portraits = await this.portraits.portraitMap(rows.map((row) => row.id));
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      fullName: row.full_name,
      abbreviation: row.abbreviation,
      nationality: row.country_driver_nationality_country_idTocountry.name,
      nationalityAlpha2: row.country_driver_nationality_country_idTocountry.alpha2_code,
      championshipWins: row.total_championship_wins,
      portraitUrl: portraits.url(row.id, null),
    }));
  }
}
