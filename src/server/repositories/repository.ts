import "server-only";
import { prisma, type Database } from "@/server/db/client";

/** Country fields the archive shows next to a driver, team or circuit. */
export type CountryRef = { alpha2Code: string | null; name: string | null };

/** A constructor with its country, as used by season and profile views. */
export type ConstructorRef = {
  id: string;
  name: string;
  countryAlpha2: string | null;
  countryName: string | null;
};

const NO_COUNTRY: CountryRef = { alpha2Code: null, name: null };

/** Unique, non-empty values, in first-seen order. */
export function uniqueIds<T extends string | number>(values: Iterable<T>): T[] {
  return [...new Set(values)].filter((value) => value !== "");
}

/**
 * Base class of every repository: holds the database client and the lookups several
 * repositories need (countries, constructors, circuit countries).
 *
 * `constructor` clashes with Object.prototype in Prisma's select types, so constructors and
 * countries are always loaded as whole rows and joined in memory instead of nested selects.
 */
export abstract class Repository {
  protected readonly db: Database;

  constructor(db: Database = prisma) {
    this.db = db;
  }

  /** Countries keyed by id. */
  protected async countriesById(ids: Iterable<string>) {
    const list = uniqueIds(ids);
    const rows = list.length ? await this.db.country.findMany({ where: { id: { in: list } } }) : [];
    return new Map(rows.map((country) => [country.id, country]));
  }

  /** Country fields for a country id, with nulls when it is unknown. */
  protected static countryRef(
    countries: Map<string, { alpha2_code: string; name: string }>,
    countryId: string | null | undefined,
  ): CountryRef {
    const country = countryId ? countries.get(countryId) : undefined;
    return country ? { alpha2Code: country.alpha2_code, name: country.name } : NO_COUNTRY;
  }

  /** Constructor rows keyed by id. */
  protected async constructorsById(ids: Iterable<string>) {
    const list = uniqueIds(ids);
    const rows = list.length ? await this.db["constructor"].findMany({ where: { id: { in: list } } }) : [];
    return new Map(rows.map((row) => [row.id, row]));
  }

  /** Constructor names keyed by id. */
  protected async constructorNames(ids: Iterable<string>): Promise<Map<string, string>> {
    const rows = await this.constructorsById(ids);
    return new Map([...rows.values()].map((row) => [row.id, row.name]));
  }

  /** Constructors with their country, keyed by id. */
  protected async constructorRefs(ids: Iterable<string>): Promise<Map<string, ConstructorRef>> {
    const constructors = await this.constructorsById(ids);
    const countries = await this.countriesById([...constructors.values()].map((row) => row.country_id));
    return new Map(
      [...constructors.values()].map((row) => {
        const country = Repository.countryRef(countries, row.country_id);
        return [row.id, { id: row.id, name: row.name, countryAlpha2: country.alpha2Code, countryName: country.name }];
      }),
    );
  }

  /** Host country of each circuit, keyed by circuit id. */
  protected async circuitCountries(circuitIds: Iterable<string>): Promise<Map<string, CircuitCountry>> {
    const ids = uniqueIds(circuitIds);
    if (ids.length === 0) return new Map();
    const circuits = await this.db.circuit.findMany({
      where: { id: { in: ids } },
      select: { id: true, country_id: true },
    });
    const countries = await this.countriesById(circuits.map((circuit) => circuit.country_id));
    return new Map(
      circuits.map((circuit) => {
        const country = Repository.countryRef(countries, circuit.country_id);
        return [circuit.id, { countryAlpha2: country.alpha2Code, countryName: country.name }];
      }),
    );
  }

  /** Season races with the host country merged in, keyed by race id. */
  protected async seasonRacesById(year: number) {
    const races = await this.db.race.findMany({
      where: { year },
      select: SEASON_RACE_SELECT,
      orderBy: { round: "asc" },
    });
    const countries = await this.circuitCountries(races.map((race) => race.circuit_id));
    return new Map(
      races.map((race) => [race.id, { ...race, ...(countries.get(race.circuit_id) ?? EMPTY_CIRCUIT_COUNTRY) }]),
    );
  }
}

export type CircuitCountry = { countryAlpha2: string | null; countryName: string | null };

const EMPTY_CIRCUIT_COUNTRY: CircuitCountry = { countryAlpha2: null, countryName: null };

/** Fields of a race that season views need: round, names and circuit. */
export const SEASON_RACE_SELECT = {
  id: true,
  round: true,
  official_name: true,
  grand_prix: { select: { short_name: true } },
  circuit_id: true,
} as const;
