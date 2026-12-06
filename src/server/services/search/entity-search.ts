import "server-only";
import {
  compareByNameQuery,
  MIN_SEARCH_QUERY_LENGTH,
  SEARCH_CANDIDATE_LIMIT,
  SEARCH_RESULT_LIMIT,
  searchTokens,
  type RankableName,
} from "@/lib/search/name-query";

/** Candidates whose name starts with the query; fetched alongside the broad token match. */
const PREFERRED_CANDIDATE_LIMIT = 40;

/**
 * Name search shared by drivers and constructors: fetch candidates, drop duplicates,
 * rank them by how closely they match the typed query, keep the top results and map them.
 * Subclasses supply the query and the mapping.
 */
export abstract class EntitySearch<TRow extends { id: string }, THit> {
  async search(query: string): Promise<THit[]> {
    const trimmed = query.trim();
    const tokens = searchTokens(trimmed);
    if (trimmed.length < MIN_SEARCH_QUERY_LENGTH || tokens.length === 0) return [];

    const candidates = await this.candidates(trimmed, tokens, {
      preferred: PREFERRED_CANDIDATE_LIMIT,
      broad: SEARCH_CANDIDATE_LIMIT,
    });
    const ranked = rankCandidates(candidates, trimmed, (row) => this.rankable(row)).slice(0, SEARCH_RESULT_LIMIT);
    return this.toHits(ranked);
  }

  protected abstract candidates(
    query: string,
    tokens: readonly string[],
    limits: { preferred: number; broad: number },
  ): Promise<TRow[]>;

  /** Name fields used for ranking. */
  protected abstract rankable(row: TRow): RankableName;

  protected abstract toHits(rows: TRow[]): Promise<THit[]>;
}

/** Removes duplicate ids (first occurrence wins) and sorts by name match, then titles. */
export function rankCandidates<T extends { id: string }>(
  rows: readonly T[],
  query: string,
  rankable: (row: T) => RankableName,
): T[] {
  const seen = new Set<string>();
  const unique = rows.filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
  const compare = compareByNameQuery(query);
  return unique.sort((a, b) => compare(rankable(a), rankable(b)));
}
