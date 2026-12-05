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

describe("availableRaceTabs with lap data", () => {
  it("adds lap and strategy tabs when the data exists", () => {
    assert.deepEqual(availableRaceTabs(emptyRace(), { laps: true, stints: true }), ["results", "laps", "strategy"]);
  });
});

describe("isRaceTabId", () => {
  it("narrows known ids", () => {
    assert.equal(isRaceTabId("pitstops"), true);
    assert.equal(isRaceTabId("telemetry"), false);
    assert.equal(isRaceTabId(null), false);
  });
});
