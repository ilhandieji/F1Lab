import "server-only";
import type { TeamInfo } from "@/lib/grid/types";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { SeasonRecords } from "@/server/repositories/season.repository";

type ConstructorRef = {
  id: string;
  name: string;
  countryAlpha2?: string | null;
  countryName?: string | null;
};

/** Year-aware constructor identities, including the badge for that season. */
export class TeamCatalog {
  private readonly year: number;
  private readonly teams = new Map<string, TeamInfo>();

  constructor(year: number) {
    this.year = year;
  }

  /** A catalog with every team that appears anywhere in the season's records. */
  static fromSeason(year: number, records: SeasonRecords): TeamCatalog {
    const catalog = new TeamCatalog(year);
    for (const row of [...records.seasonConstructors, ...records.raceResults, ...records.entrantDrivers, ...records.sprintResults]) {
      catalog.register(row.constructor);
    }
    return catalog;
  }

  register(constructor: ConstructorRef): TeamInfo {
    const existing = this.teams.get(constructor.id);
    if (existing) return existing;

    const logo = getTeamLogo(constructor.id, this.year);
    const team: TeamInfo = {
      id: constructor.id,
      name: constructor.name,
      logoPath: logo?.src ?? null,
      lightLogo: logo?.light ?? false,
      countryAlpha2: constructor.countryAlpha2 ?? null,
      countryName: constructor.countryName ?? null,
    };
    this.teams.set(team.id, team);
    return team;
  }

  get(id: string): TeamInfo | undefined {
    return this.teams.get(id);
  }

  all(): TeamInfo[] {
    return [...this.teams.values()];
  }
}
