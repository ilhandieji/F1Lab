import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lapColumns, matchRace, sessionCode, summarizeWeather } from "./openf1-lib.mjs";

describe("sessionCode", () => {
  it("maps OpenF1 session names", () => {
    assert.equal(sessionCode("Race"), "R");
    assert.equal(sessionCode("Sprint Shootout"), "SQ");
    assert.equal(sessionCode("Sprint Qualifying"), "SQ");
    assert.equal(sessionCode("Practice 2"), "FP2");
    assert.equal(sessionCode("Day 1"), null);
  });
});

describe("summarizeWeather", () => {
  it("averages samples and flags rain", () => {
    const summary = summarizeWeather([
      { air_temperature: 20, track_temperature: 30, humidity: 50, wind_speed: 1, rainfall: 0 },
      { air_temperature: 22, track_temperature: 34, humidity: 60, wind_speed: 3, rainfall: 1 },
    ]);
    assert.deepEqual(summary, { air_temp_c: 21, track_temp_c: 32, humidity_pct: 55, wind_speed_kmh: 7.2, rainfall: true });
  });
  it("returns null without samples", () => {
    assert.equal(summarizeWeather([]), null);
  });
});

describe("lapColumns", () => {
  it("converts seconds to milliseconds", () => {
    const row = lapColumns({ lap_number: 3, lap_duration: 91.234, duration_sector_1: 30.1, i1_speed: 301.4, is_pit_out_lap: false });
    assert.equal(row.time_ms, 91234);
    assert.equal(row.sector1_ms, 30100);
    assert.equal(row.sector2_ms, null);
    assert.equal(row.speed_i1, 301);
  });
});

describe("matchRace", () => {
  const races = [{ id: 1, year: 2024, date: "2024-11-23" }, { id: 2, year: 2024, date: "2024-12-08" }];
  it("matches a night race whose UTC start is the next day", () => {
    assert.equal(matchRace(races, 2024, "2024-11-24T06:00:00+00:00")?.id, 1);
  });
  it("returns null when nothing is close", () => {
    assert.equal(matchRace(races, 2024, "2024-10-01T12:00:00+00:00"), null);
  });
});
