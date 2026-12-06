import "server-only";
import type { ConstructorSearchHit } from "@/lib/constructor/types";
import type { RankableName } from "@/lib/search/name-query";
import type { ConstructorRepository, ConstructorSearchCandidate } from "@/server/repositories/constructor.repository";
import { EntitySearch } from "./entity-search";

export class ConstructorSearch extends EntitySearch<ConstructorSearchCandidate, ConstructorSearchHit> {
  private readonly constructors: ConstructorRepository;

  constructor(constructors: ConstructorRepository) {
    super();
    this.constructors = constructors;
  }

  protected override candidates(query: string, tokens: readonly string[], limits: { preferred: number; broad: number }) {
    return this.constructors.searchCandidates(query, tokens, limits);
  }

  protected override rankable(row: ConstructorSearchCandidate): RankableName {
    return { name: row.name, fullName: row.full_name, championshipWins: row.total_championship_wins };
  }

  protected override async toHits(rows: ConstructorSearchCandidate[]): Promise<ConstructorSearchHit[]> {
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      fullName: row.full_name,
      country: row.country?.name ?? "—",
      countryAlpha2: row.country?.alpha2_code ?? null,
      championshipWins: row.total_championship_wins,
    }));
  }
}
