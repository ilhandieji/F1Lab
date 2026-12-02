import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calendarAge } from "./age.ts";

describe("calendarAge", () => {
  it("gives Verstappen's age at his first win as 18y 228d", () => {
    assert.deepEqual(calendarAge(new Date("1997-09-30"), new Date("2016-05-15")), { years: 18, days: 228 });
  });
  it("is zero days on a birthday", () => {
    assert.deepEqual(calendarAge(new Date("1980-06-10"), new Date("2000-06-10")), { years: 20, days: 0 });
  });
  it("counts the day before a birthday in the previous year", () => {
    assert.deepEqual(calendarAge(new Date("1980-06-10"), new Date("2000-06-09")), { years: 19, days: 365 });
  });
});
