import "server-only";
import { Repository, uniqueIds } from "./repository";

const NATIONALITY = { country_driver_nationality_country_idTocountry: true } as const;

/** Text filter used by the name search; `mode` makes Postgres compare case-insensitively. */
function contains(token: string) {
  return { contains: token, mode: "insensitive" as const };
}

function startsWith(token: string) {
  return { startsWith: token, mode: "insensitive" as const };
}

/** Countries match from three letters on, so "ger" finds German drivers. */
const COUNTRY_TOKEN_MIN_LENGTH = 3;

function driverTokenWhere(token: string) {
  return {
    OR: [
      { full_name: contains(token) },
      { name: contains(token) },
      { last_name: contains(token) },
      { first_name: contains(token) },
      { abbreviation: contains(token) },
      ...(token.length >= COUNTRY_TOKEN_MIN_LENGTH
        ? [
            {
              country_driver_nationality_country_idTocountry: {
                OR: [{ name: startsWith(token) }, { demonym: startsWith(token) }],
              },
            },
          ]
        : []),
    ],
  };
}

export class DriverRepository extends Repository {
  /** One driver with countries, family links, career years and uploaded portraits. */
  async findProfile(driverId: string) {
    return this.db.driver.findUnique({
      where: { id: driverId },
      include: {
        country_driver_country_of_birth_country_idTocountry: true,
        country_driver_nationality_country_idTocountry: true,
        country_driver_second_nationality_country_idTocountry: true,
        driver_family_relationship_driver_family_relationship_driver_idTodriver: {
          orderBy: { position_display_order: "asc" },
          include: {
            driver_driver_family_relationship_other_driver_idTodriver: {
              select: { id: true, full_name: true, abbreviation: true, ...NATIONALITY },
            },
          },
        },
        season_driver: { orderBy: { year: "asc" }, select: { year: true } },
        driver_portrait: { select: { season_key: true, object_key: true } },
      },
    });
  }

  /** A driver's season: totals, standing, team entries, race and sprint results. */
  async findSeason(driverId: string, year: number) {
    const [seasonDriver, standing, entrantDrivers, raceResults, sprintResults, raceById] = await Promise.all([
      this.db.season_driver.findUnique({ where: { year_driver_id: { year, driver_id: driverId } } }),
      this.db.season_driver_standing.findFirst({
        where: { year, driver_id: driverId },
        select: { position_text: true, position_number: true, points: true, championship_won: true },
      }),
      this.db.season_entrant_driver.findMany({ where: { year, driver_id: driverId } }),
      this.db.race_data.findMany({ where: { driver_id: driverId, type: "RACE_RESULT", race: { year } } }),
      this.db.race_data.findMany({ where: { driver_id: driverId, type: "SPRINT_RACE_RESULT", race: { year } } }),
      this.seasonRacesById(year),
    ]);

    const constructors = await this.constructorRefs(
      [...entrantDrivers, ...raceResults, ...sprintResults].map((row) => row.constructor_id),
    );
    const withRace = <T extends { constructor_id: string; race_id: number }>(row: T) => ({
      ...row,
      constructor: constructors.get(row.constructor_id) ?? null,
      race: raceById.get(row.race_id) ?? null,
    });

    return {
      seasonDriver,
      standing,
      entrantDrivers: entrantDrivers.map((entry) => ({
        ...entry,
        constructor: constructors.get(entry.constructor_id) ?? null,
      })),
      raceResults: raceResults.map(withRace),
      sprintResults: sprintResults.map(withRace),
    };
  }

  /**
   * Name search candidates: drivers whose name starts with the query come first, then any
   * driver matching every token. The caller ranks and trims the merged list.
   */
  async searchCandidates(query: string, tokens: readonly string[], limits: { preferred: number; broad: number }) {
    const tokenWhere = { AND: tokens.map(driverTokenWhere) };
    const prefix = startsWith(query);
    const [preferred, broad] = await Promise.all([
      this.db.driver.findMany({
        where: {
          AND: [
            tokenWhere,
            {
              OR: [
                { name: prefix },
                { full_name: prefix },
                { first_name: prefix },
                { last_name: prefix },
                { abbreviation: { equals: query, mode: "insensitive" } },
              ],
            },
          ],
        },
        take: limits.preferred,
        include: NATIONALITY,
      }),
      this.db.driver.findMany({ where: tokenWhere, take: limits.broad, include: NATIONALITY }),
    ]);
    return [...preferred, ...broad];
  }

  /** Team the driver raced for most in each season, from race results. */
  async mainTeamBySeason(driverId: string): Promise<Map<number, string>> {
    // No `select`: race_data has a `constructor` relation that breaks Prisma's select typing.
    const results = await this.db.race_data.findMany({ where: { driver_id: driverId, type: "RACE_RESULT" } });
    const races = await this.db.race.findMany({
      where: { id: { in: uniqueIds(results.map((r) => r.race_id)) } },
      select: { id: true, year: true },
    });
    const yearOf = new Map(races.map((race) => [race.id, race.year]));
    const counts = new Map<number, Map<string, number>>();
    for (const result of results) {
      const year = yearOf.get(result.race_id);
      if (year === undefined) continue;
      const byTeam = counts.get(year) ?? new Map<string, number>();
      byTeam.set(result.constructor_id, (byTeam.get(result.constructor_id) ?? 0) + 1);
      counts.set(year, byTeam);
    }
    const mainTeam = new Map<number, string>();
    for (const [year, byTeam] of counts) {
      mainTeam.set(year, [...byTeam].sort((a, b) => b[1] - a[1])[0]![0]);
    }
    return mainTeam;
  }
}

export type DriverProfileRecord = NonNullable<Awaited<ReturnType<DriverRepository["findProfile"]>>>;
export type DriverSeasonRecord = Awaited<ReturnType<DriverRepository["findSeason"]>>;
export type DriverSearchCandidate = Awaited<ReturnType<DriverRepository["searchCandidates"]>>[number];
