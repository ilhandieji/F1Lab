import "server-only";
import { Repository } from "./repository";

/** Per-season statistics shared by engine and tyre manufacturer tables. */
export type ManufacturerSeasonRow = {
  year: number;
  position_text?: string | null;
  total_race_starts: number;
  total_race_wins: number;
  total_podiums: number;
  total_pole_positions: number;
  total_points?: unknown;
};

export class ManufacturerRepository extends Repository {
  async findEngine(id: string) {
    const manufacturer = await this.db.engine_manufacturer.findUnique({ where: { id } });
    if (!manufacturer) return null;
    const [seasons, links] = await Promise.all([
      this.db.season_engine_manufacturer.findMany({ where: { engine_manufacturer_id: id }, orderBy: { year: "desc" } }),
      this.db.season_entrant_engine.findMany({ where: { engine_manufacturer_id: id }, distinct: ["year", "constructor_id"] }),
    ]);
    return {
      manufacturer,
      championshipWins: manufacturer.total_championship_wins as number | null,
      points: manufacturer.total_points as unknown,
      seasons: seasons as ManufacturerSeasonRow[],
      links: links.map(({ year, constructor_id }) => ({ year, constructor_id })),
    };
  }

  async findTyre(id: string) {
    const manufacturer = await this.db.tyre_manufacturer.findUnique({ where: { id } });
    if (!manufacturer) return null;
    const [seasons, links] = await Promise.all([
      this.db.season_tyre_manufacturer.findMany({ where: { tyre_manufacturer_id: id }, orderBy: { year: "desc" } }),
      this.db.season_entrant_tyre_manufacturer.findMany({
        where: { tyre_manufacturer_id: id },
        distinct: ["year", "constructor_id"],
      }),
    ]);
    return {
      manufacturer,
      championshipWins: null,
      points: null as unknown,
      seasons: seasons as ManufacturerSeasonRow[],
      links: links.map(({ year, constructor_id }) => ({ year, constructor_id })),
    };
  }

  async country(countryId: string) {
    return Repository.countryRef(await this.countriesById([countryId]), countryId);
  }

  async teamNames(constructorIds: Iterable<string>) {
    return this.constructorNames(constructorIds);
  }
}

export type ManufacturerRecord = NonNullable<Awaited<ReturnType<ManufacturerRepository["findEngine"]>>>;
