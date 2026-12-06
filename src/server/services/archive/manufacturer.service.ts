import "server-only";
import { pointsToNumber } from "@/lib/format/decimal";
import type { ManufacturerKind, ManufacturerProfile } from "@/lib/manufacturer/types";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { ManufacturerRepository } from "@/server/repositories/manufacturer.repository";

/** Engine and tyre manufacturer pages. */
export class ManufacturerService {
  private readonly manufacturers: ManufacturerRepository;

  constructor(manufacturers: ManufacturerRepository) {
    this.manufacturers = manufacturers;
  }

  async getProfile(kind: ManufacturerKind, id: string): Promise<ManufacturerProfile | null> {
    const loaded = kind === "engine" ? await this.manufacturers.findEngine(id) : await this.manufacturers.findTyre(id);
    if (!loaded) return null;
    const { manufacturer, seasons, links } = loaded;

    const [country, teamNames] = await Promise.all([
      this.manufacturers.country(manufacturer.country_id),
      this.manufacturers.teamNames(links.map((link) => link.constructor_id)),
    ]);
    const teamsByYear = Map.groupBy(links, (link) => link.year);

    return {
      kind,
      id: manufacturer.id,
      name: manufacturer.name,
      countryAlpha2: country.alpha2Code,
      countryName: country.name,
      totals: {
        championshipWins: loaded.championshipWins,
        raceStarts: manufacturer.total_race_starts,
        raceWins: manufacturer.total_race_wins,
        podiums: manufacturer.total_podiums,
        polePositions: manufacturer.total_pole_positions,
        fastestLaps: manufacturer.total_fastest_laps,
        points: loaded.points === null ? null : pointsToNumber(loaded.points),
      },
      seasons: seasons.map((season) => ({
        year: season.year,
        position: season.position_text ?? null,
        raceStarts: season.total_race_starts,
        raceWins: season.total_race_wins,
        podiums: season.total_podiums,
        polePositions: season.total_pole_positions,
        points: season.total_points === undefined ? null : pointsToNumber(season.total_points),
        teams: (teamsByYear.get(season.year) ?? [])
          .map((link) => {
            const logo = getTeamLogo(link.constructor_id, season.year);
            return {
              id: link.constructor_id,
              name: teamNames.get(link.constructor_id) ?? link.constructor_id,
              logoPath: logo?.src ?? null,
              lightLogo: logo?.light ?? false,
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name)),
      })),
    };
  }
}
