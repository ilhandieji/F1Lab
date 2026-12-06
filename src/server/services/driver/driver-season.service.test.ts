import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DriverRepository, DriverSeasonRecord } from "@/server/repositories/driver.repository";
import { DriverSeasonService } from "./driver-season.service";

const redBull = { id: "red-bull", name: "Red Bull", countryAlpha2: "AT", countryName: "Austria" };
const race = (round: number) => ({
  id: 1000 + round,
  round,
  official_name: `Formula 1 Test Grand Prix ${round} 2021`,
  grand_prix: { short_name: `Test Grand Prix ${round}` },
  circuit_id: "test",
  countryAlpha2: "NL",
  countryName: "Netherlands",
});
const result = (round: number, overrides: Record<string, unknown> = {}) => ({
  race_id: 1000 + round,
  constructor_id: "red-bull",
  position_text: "1",
  position_number: 1,
  race_points: "25",
  race_grid_position_text: "1",
  race_pole_position: true,
  race_fastest_lap: false,
  race_reason_retired: null,
  race_driver_of_the_day: false,
  constructor: redBull,
  race: race(round),
  ...overrides,
});

/** Only the method the service calls; the cast keeps the test free of Prisma types. */
function fakeRepository(records: unknown): DriverRepository {
  return { findSeason: async () => records } as unknown as DriverRepository;
}

describe("DriverSeasonService", () => {
  it("maps standings, totals, team stints and sorted race results", async () => {
    const records = {
      seasonDriver: null,
      standing: { position_text: "1", position_number: 1, points: "395.5", championship_won: true },
      entrantDrivers: [{ constructor_id: "red-bull", rounds: null, rounds_text: null, test_driver: false, constructor: redBull }],
      raceResults: [
        result(2, { position_text: "DNF", position_number: null, race_points: null, race_reason_retired: "Tyre" }),
        result(1),
        result(3, { race: null }),
      ],
      sprintResults: [],
    } satisfies Partial<Record<keyof DriverSeasonRecord, unknown>>;

    const view = await new DriverSeasonService(fakeRepository(records)).getSeason("max-verstappen", 2021);

    assert.deepEqual(view.standing, { position: "1", positionNumber: 1, points: 395.5, championshipWon: true });
    assert.equal(view.totals, null);
    assert.equal(view.teams.length, 1);
    assert.equal(view.teams[0]!.team.name, "Red Bull");
    assert.deepEqual(
      view.races.map((r) => [r.round, r.grandPrixName, r.points, r.retired]),
      [
        [1, "Test Grand Prix 1", 25, false],
        [2, "Test Grand Prix 2", 0, true],
      ],
    );
  });
});
