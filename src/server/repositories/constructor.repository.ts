import "server-only";
import type { chassis, engine, engine_manufacturer, entrant, tyre_manufacturer } from "../../../generated/prisma/client";
import { Repository, uniqueIds } from "./repository";

function contains(token: string) {
  return { contains: token, mode: "insensitive" as const };
}

function startsWith(token: string) {
  return { startsWith: token, mode: "insensitive" as const };
}

const COUNTRY_TOKEN_MIN_LENGTH = 3;

function constructorTokenWhere(token: string) {
  return {
    OR: [
      { full_name: contains(token) },
      { name: contains(token) },
      ...(token.length >= COUNTRY_TOKEN_MIN_LENGTH
        ? [{ country: { OR: [{ name: startsWith(token) }, { demonym: startsWith(token) }] } }]
        : []),
    ],
  };
}

/** Looks up `id` in `map` and returns null instead of undefined. */
function pick<K, V>(map: Map<K, V>, id: K): V | null {
  return map.get(id) ?? null;
}

export class ConstructorRepository extends Repository {
  /** One constructor with country, seasons and chronology links (predecessors/successors). */
  async findProfile(constructorId: string) {
    const record = await this.db["constructor"].findUnique({ where: { id: constructorId } });
    if (!record) return null;

    const [countries, seasonYears, chronologyLinks] = await Promise.all([
      this.countriesById([record.country_id]),
      // No `select`: tables with a `constructor` relation break Prisma's select typing.
      this.db.season_constructor.findMany({ where: { constructor_id: constructorId }, orderBy: { year: "asc" } }),
      this.db.constructor_chronology.findMany({
        where: { constructor_id: constructorId },
        orderBy: { position_display_order: "asc" },
      }),
    ]);
    const others = await this.constructorRefs(chronologyLinks.map((link) => link.other_constructor_id));
    const country = Repository.countryRef(countries, record.country_id);

    return {
      record,
      countryName: country.name ?? "—",
      countryAlpha2: country.alpha2Code,
      seasonYears: seasonYears.map((entry) => entry.year),
      chronology: chronologyLinks.map((link) => ({
        ...link,
        otherConstructor: pick(others, link.other_constructor_id),
      })),
    };
  }

  /** Everything a constructor season page shows: entries, lineup, chassis, engines, results. */
  async findSeason(constructorId: string, year: number) {
    const where = { year, constructor_id: constructorId };
    const [
      seasonConstructor,
      standingRows,
      entrantConstructors,
      entrantDrivers,
      entrantChassis,
      entrantEngines,
      entrantTyres,
      raceStandings,
      raceResults,
      raceById,
      seasonEntrants,
    ] = await Promise.all([
      this.db.season_constructor.findUnique({ where: { year_constructor_id: where } }),
      this.db.season_constructor_standing.findMany({ where, orderBy: { position_display_order: "asc" }, take: 1 }),
      this.db.season_entrant_constructor.findMany({ where }),
      this.db.season_entrant_driver.findMany({ where }),
      this.db.season_entrant_chassis.findMany({ where }),
      this.db.season_entrant_engine.findMany({ where }),
      this.db.season_entrant_tyre_manufacturer.findMany({ where }),
      this.db.race_constructor_standing.findMany({ where: { constructor_id: constructorId, race: { year } } }),
      this.db.race_data.findMany({ where: { constructor_id: constructorId, type: "RACE_RESULT", race: { year } } }),
      this.seasonRacesById(year),
      this.db.season_entrant.findMany({ where: { year }, select: { entrant_id: true, country_id: true } }),
    ]);
    const standing = standingRows[0] ?? null;
    const entries = [...entrantConstructors, ...entrantDrivers, ...entrantChassis, ...entrantEngines, ...entrantTyres];

    const [entrants, drivers, chassis, engines, engineManufacturers, tyreManufacturers, countries] = await Promise.all([
      this.byIds("entrant", entries.map((e) => e.entrant_id)),
      this.driversWithNationality([...entrantDrivers, ...raceResults].map((e) => e.driver_id)),
      this.byIds("chassis", entrantChassis.map((e) => e.chassis_id)),
      this.byIds("engine", entrantEngines.map((e) => e.engine_id)),
      this.byIds("engine_manufacturer", [
        ...entries.map((e) => e.engine_manufacturer_id),
        ...raceStandings.map((e) => e.engine_manufacturer_id),
        ...raceResults.map((e) => e.engine_manufacturer_id),
        ...(standing ? [standing.engine_manufacturer_id] : []),
      ]),
      this.byIds("tyre_manufacturer", [...entrantTyres, ...raceResults].map((e) => e.tyre_manufacturer_id)),
      this.countriesById(seasonEntrants.map((e) => e.country_id)),
    ]);

    const entrantCountry = new Map(
      seasonEntrants.map((e) => [e.entrant_id, countries.get(e.country_id)?.name ?? "—"]),
    );
    const common = <T extends { entrant_id: string; engine_manufacturer_id: string }>(entry: T) => ({
      ...entry,
      entrant: pick(entrants, entry.entrant_id),
      engineManufacturer: pick(engineManufacturers, entry.engine_manufacturer_id),
    });
    const roundOf = (raceId: number) => raceById.get(raceId)?.round ?? 0;

    return {
      seasonConstructor,
      standing: standing
        ? { ...standing, engineManufacturer: pick(engineManufacturers, standing.engine_manufacturer_id) }
        : null,
      entrantConstructors: entrantConstructors.map((entry) => ({
        ...common(entry),
        entrantCountry: entrantCountry.get(entry.entrant_id) ?? "—",
      })),
      entrantDrivers: entrantDrivers.map((entry) => ({ ...common(entry), driver: pick(drivers, entry.driver_id) })),
      entrantChassis: entrantChassis.map((entry) => ({ ...common(entry), chassis: pick(chassis, entry.chassis_id) })),
      entrantEngines: entrantEngines.map((entry) => ({ ...common(entry), engine: pick(engines, entry.engine_id) })),
      entrantTyres: entrantTyres.map((entry) => ({
        ...common(entry),
        tyreManufacturer: pick(tyreManufacturers, entry.tyre_manufacturer_id),
      })),
      raceStandings: [...raceStandings]
        .sort((a, b) => roundOf(a.race_id) - roundOf(b.race_id))
        .map((entry) => ({
          ...entry,
          race: pick(raceById, entry.race_id),
          engineManufacturer: pick(engineManufacturers, entry.engine_manufacturer_id),
        })),
      raceResults: raceResults.map((entry) => ({
        ...entry,
        race: pick(raceById, entry.race_id),
        driver: pick(drivers, entry.driver_id),
        engineManufacturer: pick(engineManufacturers, entry.engine_manufacturer_id),
        tyreManufacturer: pick(tyreManufacturers, entry.tyre_manufacturer_id),
      })),
    };
  }

  /** Name search candidates; see DriverRepository.searchCandidates. */
  async searchCandidates(query: string, tokens: readonly string[], limits: { preferred: number; broad: number }) {
    const tokenWhere = { AND: tokens.map(constructorTokenWhere) };
    const prefix = startsWith(query);
    const include = { country: true } as const;
    const [preferred, broad] = await Promise.all([
      this.db["constructor"].findMany({
        where: { AND: [tokenWhere, { OR: [{ name: prefix }, { full_name: prefix }] }] },
        take: limits.preferred,
        include,
      }),
      this.db["constructor"].findMany({ where: tokenWhere, take: limits.broad, include }),
    ]);
    return [...preferred, ...broad];
  }

  private async driversWithNationality(ids: Iterable<string>) {
    const list = uniqueIds(ids);
    const rows = list.length
      ? await this.db.driver.findMany({
          where: { id: { in: list } },
          include: { country_driver_nationality_country_idTocountry: true },
        })
      : [];
    return new Map(rows.map((row) => [row.id, row]));
  }

  /** Rows of a simple lookup table (id primary key) keyed by id. */
  private async byIds<M extends keyof LookupRows>(
    model: M,
    ids: Iterable<string>,
  ): Promise<Map<string, LookupRow<M>>> {
    const list = uniqueIds(ids);
    if (list.length === 0) return new Map();
    const delegate = this.db[model] as unknown as {
      findMany(args: { where: { id: { in: string[] } } }): Promise<Array<LookupRow<M>>>;
    };
    const rows = await delegate.findMany({ where: { id: { in: list } } });
    return new Map(rows.map((row) => [row.id, row]));
  }
}

type LookupRows = {
  entrant: entrant;
  chassis: chassis;
  engine: engine;
  engine_manufacturer: engine_manufacturer;
  tyre_manufacturer: tyre_manufacturer;
};
type LookupRow<M extends keyof LookupRows> = LookupRows[M];

export type ConstructorProfileRecord = NonNullable<Awaited<ReturnType<ConstructorRepository["findProfile"]>>>;
export type ConstructorSeasonRecord = Awaited<ReturnType<ConstructorRepository["findSeason"]>>;
export type ConstructorSearchCandidate = Awaited<ReturnType<ConstructorRepository["searchCandidates"]>>[number];
