import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { availableRaceTabs, isRaceTabId, type RaceWeekend } from "./types.ts";

function emptyRace(overrides: Partial<RaceWeekend> = {}): RaceWeekend {
  return {
    results: [],
    sprint: [],
    qualifying: [],
    extraQualifying: [],
    startingGrid: [],
    sprintGrid: [],
    practice: [],
    pitStops: [],
    fastestLaps: [],
    driverOfTheDay: [],
    driverStandings: [],
    constructorStandings: [],
    ...overrides,
  } as RaceWeekend;
}

describe("availableRaceTabs", () => {
  it("always offers race results", () => {
    assert.deepEqual(availableRaceTabs(emptyRace()), ["results"]);
  });
  it("adds tabs only for sessions that have rows, in display order", () => {
    const race = emptyRace({
      pitStops: [{} as RaceWeekend["pitStops"][number]],
      qualifying: [{} as RaceWeekend["qualifying"][number]],
    });
    assert.deepEqual(availableRaceTabs(race), ["results", "qualifying", "pitstops"]);
  });
});

describe("isRaceTabId", () => {
  it("narrows known ids", () => {
    assert.equal(isRaceTabId("pitstops"), true);
    assert.equal(isRaceTabId("laps"), false);
    assert.equal(isRaceTabId(null), false);
  });
});
