import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { raceStartHourUtc, summarizeRaceWindow } from "./weather-lib.mjs";

describe("raceStartHourUtc", () => {
  it("uses the recorded UTC start", () => {
    assert.equal(raceStartHourUtc("13:00", 9.3), 13);
  });
  it("estimates 14:00 local from longitude when unknown", () => {
    assert.equal(raceStartHourUtc(null, 9.3), 13);
    assert.equal(raceStartHourUtc(null, -75), 19);
    assert.equal(raceStartHourUtc(null, 151), 4);
  });
});

describe("summarizeRaceWindow", () => {
  const hourly = {
    time: ["2024-01-01T13:00", "2024-01-01T14:00", "2024-01-01T23:00", "2024-01-02T00:00"],
    temperature_2m: [20, 22, 10, 9],
    relative_humidity_2m: [50, 60, 80, 85],
    precipitation: [0, 0.5, 0, 1],
    wind_speed_10m: [10, 12, 5, 6],
    weather_code: [1, 61, 0, 63],
  };
  it("averages the two hours from the start", () => {
    assert.deepEqual(summarizeRaceWindow(hourly, "2024-01-01", 13), {
      air_temp_c: 21,
      humidity_pct: 55,
      wind_speed_kmh: 11,
      precipitation_mm: 0.5,
      rainfall: true,
      weather_code: 61,
    });
  });
  it("crosses midnight into the next day", () => {
    assert.equal(summarizeRaceWindow(hourly, "2024-01-01", 23)?.air_temp_c, 9.5);
  });
});
