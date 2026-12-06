import "server-only";
import type { SeasonActivity, SeasonGrid } from "@/lib/grid/types";
import type { PortraitRepository } from "@/server/repositories/portrait.repository";
import type { SeasonRepository } from "@/server/repositories/season.repository";
import { ConstructorStandingsBuilder } from "./constructor-standings";
import { OpeningGridBuilder } from "./opening-grid";
import { SeasonActivityBuilder } from "./season-activity";
import { TeamCatalog } from "./team-catalog";

function activityDriverIds(activity: SeasonActivity): string[] {
  const ids = new Set<string>();
  for (const driver of [...activity.drivers, ...activity.testDrivers]) ids.add(driver.id);
  for (const event of activity.events) {
    for (const change of event.changes) {
      for (const person of [...change.outgoing, ...change.incoming]) ids.add(person.id);
    }
  }
  return [...ids];
}

/** Season grid: opening lineup, constructor standings and the activity timeline. */
export class SeasonGridService {
  private readonly seasons: SeasonRepository;
  private readonly portraits: PortraitRepository;

  constructor(seasons: SeasonRepository, portraits: PortraitRepository) {
    this.seasons = seasons;
    this.portraits = portraits;
  }

  /** The grid without portrait URLs; safe to cache for hours. */
  async getGrid(year: number): Promise<SeasonGrid> {
    const records = await this.seasons.findSeason(year);
    const teams = TeamCatalog.fromSeason(year, records);
    const openingGrid = new OpeningGridBuilder(records, teams);
    const openingTeamByDriver = openingGrid.openingTeamByDriver();
    const startingDrivers = openingGrid.build(openingTeamByDriver);

    return {
      year,
      startingDrivers,
      highestPoints: Math.max(...startingDrivers.map((driver) => driver.points), 1),
      ...new ConstructorStandingsBuilder(year, records, teams).build(),
      activity: new SeasonActivityBuilder(records, teams).build(openingTeamByDriver),
    };
  }

  /** Fills in portrait URLs for every driver on the grid, for that season. */
  async withPortraits(grid: SeasonGrid): Promise<SeasonGrid> {
    const ids = [...grid.startingDrivers.map((driver) => driver.id), ...activityDriverIds(grid.activity)];
    const portraits = await this.portraits.portraitMap(ids);
    const withUrl = <T extends { id: string }>(person: T) => ({ ...person, portraitUrl: portraits.url(person.id, grid.year) });

    return {
      ...grid,
      startingDrivers: grid.startingDrivers.map(withUrl),
      activity: {
        ...grid.activity,
        drivers: grid.activity.drivers.map(withUrl),
        testDrivers: grid.activity.testDrivers.map(withUrl),
        events: grid.activity.events.map((event) => ({
          ...event,
          changes: event.changes.map((change) => ({
            ...change,
            outgoing: change.outgoing.map(withUrl),
            incoming: change.incoming.map(withUrl),
          })),
        })),
      },
    };
  }
}
