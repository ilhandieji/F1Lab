import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POINTS_PRESETS, constructorStandings, driverStandings, parsePointsList, type ResultRow } from "./points-engine.ts";

const row = (round: number, driverId: string, position: number | null, extra: Partial<ResultRow> = {}): ResultRow => ({
  raceId: round,
  round,
  session: "race",
  driverId,
  constructorId: driverId === "b" ? "t2" : "t1",
  position,
  fastestLap: false,
  ...extra,
});

describe("driverStandings", () => {
  it("scores positions and ranks by points", () => {
    const rows = [row(1, "a", 1), row(1, "b", 2), row(2, "a", 2), row(2, "b", 1)];
    const table = driverStandings(rows, POINTS_PRESETS["2010"]);
    assert.deepEqual(table.map((e) => [e.id, e.points, e.position]), [["a", 43, 1], ["b", 43, 1]].map(([id, p]) => [id, p, 1]));
  });

  it("drops results beyond best N, as in 1988", () => {
    const rows = [row(1, "a", 1), row(2, "a", 2), row(3, "a", 2), row(1, "b", 2), row(2, "b", 1), row(3, "b", 1)];
    const system = { ...POINTS_PRESETS["1961"], bestResults: 2 };
    const table = driverStandings(rows, system);
    assert.equal(table[0]!.id, "b");
    assert.equal(table[0]!.points, 18);
    const a = table.find((e) => e.id === "a")!;
    assert.equal(a.points, 15);
    assert.equal(a.dropped, 6);
  });

  it("adds the fastest-lap point only inside the top ten when required", () => {
    const rows = [row(1, "a", 11, { fastestLap: true }), row(1, "b", 10, { fastestLap: true })];
    const table = driverStandings(rows, POINTS_PRESETS["2019"]);
    assert.equal(table.find((e) => e.id === "a")!.points, 0);
    assert.equal(table.find((e) => e.id === "b")!.points, 2);
  });

  it("ignores sprints when the system has no sprint points", () => {
    const rows = [row(1, "a", 1, { session: "sprint" }), row(1, "b", 1)];
    assert.equal(driverStandings(rows, POINTS_PRESETS["2010"]).length, 1);
    assert.equal(driverStandings(rows, POINTS_PRESETS["2022"]).find((e) => e.id === "a")!.points, 8);
  });

  it("breaks ties on count-back", () => {
    const rows = [row(1, "a", 1), row(2, "a", 10), row(1, "b", 2), row(2, "b", 4)];
    // a: 25 + 1 = 26, b: 18 + 12 = 30 -> no tie; make one:
    const tie = [row(1, "a", 1), row(1, "b", 2), row(2, "b", 8)];
    const table = driverStandings(tie, { ...POINTS_PRESETS["2010"], race: [10, 6, 4, 3, 2, 1, 0, 4] });
    assert.equal(table[0]!.id, "a");
    assert.equal(table[1]!.position, 2);
    assert.ok(rows.length > 0);
  });
});

describe("constructorStandings", () => {
  it("sums both cars", () => {
    const rows = [row(1, "a", 1), row(1, "c", 2), row(1, "b", 3)];
    const table = constructorStandings(rows, POINTS_PRESETS["2010"]);
    assert.deepEqual(table.map((e) => [e.id, e.points]), [["t1", 43], ["t2", 15]]);
  });
});

describe("parsePointsList", () => {
  it("accepts commas, spaces and Persian commas", () => {
    assert.deepEqual(parsePointsList("25, 18 15،12"), [25, 18, 15, 12]);
    assert.deepEqual(parsePointsList("x,-1,3"), [0, 0, 3]);
  });
});
