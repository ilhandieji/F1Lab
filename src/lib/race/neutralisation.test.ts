import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { neutralisationPeriods } from "./neutralisation.ts";

const msg = (lap: number, message: string, flag: string | null = null) => ({ lap, category: "SafetyCar", flag, message });

describe("neutralisationPeriods", () => {
  it("pairs deploy and end messages", () => {
    const periods = neutralisationPeriods(
      [
        msg(5, "SAFETY CAR DEPLOYED"),
        msg(8, "SAFETY CAR IN THIS LAP"),
        msg(20, "VIRTUAL SAFETY CAR DEPLOYED"),
        msg(21, "VIRTUAL SAFETY CAR ENDING"),
      ],
      58,
    );
    assert.deepEqual(periods, [
      { kind: "SC", fromLap: 5, toLap: 8 },
      { kind: "VSC", fromLap: 20, toLap: 21 },
    ]);
  });
  it("closes an open period at the last lap", () => {
    assert.deepEqual(neutralisationPeriods([msg(56, "SAFETY CAR DEPLOYED")], 58), [{ kind: "SC", fromLap: 56, toLap: 58 }]);
  });
  it("tracks red flags", () => {
    const periods = neutralisationPeriods([msg(3, "RED FLAG", "RED"), msg(3, "TRACK CLEAR", "GREEN")], 50);
    assert.deepEqual(periods, [{ kind: "RED", fromLap: 3, toLap: 3 }]);
  });
});
