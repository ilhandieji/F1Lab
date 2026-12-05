import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTrace, deltaSeries, pickLap, timeAtDistance } from "./telemetry.ts";

const sample = (ms: number, speed: number) => ({
  date: new Date(Date.UTC(2024, 0, 1, 12, 0, 0, ms)).toISOString(),
  speed,
  throttle: 100,
  brake: 0,
  n_gear: 8,
  rpm: 11000,
});
const start = new Date(Date.UTC(2024, 0, 1, 12, 0, 0, 0)).toISOString();

describe("buildTrace", () => {
  it("integrates distance from speed", () => {
    const trace = buildTrace([sample(0, 360), sample(1000, 360)], start);
    assert.equal(trace[1]!.distance, 100);
    assert.equal(trace[1]!.t, 1);
  });
});

describe("timeAtDistance and deltaSeries", () => {
  const fast = buildTrace([sample(0, 360), sample(1000, 360), sample(2000, 360)], start);
  const slow = buildTrace([sample(0, 180), sample(2000, 180), sample(4000, 180)], start);
  it("interpolates", () => {
    assert.equal(timeAtDistance(fast, 50), 0.5);
    assert.equal(timeAtDistance(fast, 500), null);
  });
  it("is positive when the second car is slower", () => {
    const delta = deltaSeries(fast, slow);
    assert.deepEqual(delta.at(-1), [200, 2]);
  });
});

describe("pickLap", () => {
  const laps = [
    { lap_number: 1, lap_duration: 95, date_start: start, is_pit_out_lap: false },
    { lap_number: 2, lap_duration: 80, date_start: start, is_pit_out_lap: true },
    { lap_number: 3, lap_duration: 90, date_start: start, is_pit_out_lap: false },
    { lap_number: 4, lap_duration: null, date_start: start },
  ];
  it("finds the fastest non out-lap", () => {
    assert.equal(pickLap(laps, "fastest")?.lap_number, 3);
  });
  it("finds a numbered lap", () => {
    assert.equal(pickLap(laps, 2)?.lap_number, 2);
    assert.equal(pickLap(laps, 4), null);
  });
});
