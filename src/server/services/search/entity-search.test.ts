import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EntitySearch, rankCandidates } from "./entity-search";

type Row = { id: string; name: string; titles: number };

const rankable = (row: Row) => ({ name: row.name, fullName: row.name, championshipWins: row.titles });

/** In-memory search: candidates come from a fixed list instead of the database. */
class FakeSearch extends EntitySearch<Row, string> {
  readonly calls: Array<{ query: string; tokens: readonly string[] }> = [];
  private readonly rows: Row[];

  constructor(rows: Row[]) {
    super();
    this.rows = rows;
  }

  protected override async candidates(query: string, tokens: readonly string[]) {
    this.calls.push({ query, tokens });
    return this.rows;
  }

  protected override rankable(row: Row) {
    return rankable(row);
  }

  protected override async toHits(rows: Row[]) {
    return rows.map((row) => row.id);
  }
}

describe("rankCandidates", () => {
  it("drops duplicate ids and ranks by name match before titles", () => {
    const rows: Row[] = [
      { id: "b", name: "Bob Verstappen", titles: 4 },
      { id: "v", name: "Verstappen", titles: 0 },
      { id: "b", name: "Bob Verstappen", titles: 4 },
    ];
    assert.deepEqual(
      rankCandidates(rows, "verst", rankable).map((row) => row.id),
      ["v", "b"],
    );
  });
});

describe("EntitySearch", () => {
  it("ignores queries shorter than two characters", async () => {
    const search = new FakeSearch([{ id: "a", name: "Alonso", titles: 2 }]);
    assert.deepEqual(await search.search(" a "), []);
    assert.equal(search.calls.length, 0);
  });

  it("passes the trimmed query and its tokens, then maps the ranked rows", async () => {
    const search = new FakeSearch([
      { id: "hill-graham", name: "Graham Hill", titles: 2 },
      { id: "hill-damon", name: "Damon Hill", titles: 1 },
    ]);
    assert.deepEqual(await search.search("  damon hill "), ["hill-damon", "hill-graham"]);
    assert.deepEqual(search.calls, [{ query: "damon hill", tokens: ["damon", "hill"] }]);
  });
});
