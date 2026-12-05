import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { pointsToNumber } from "@/lib/decimal";
import type { TeamInfo } from "@/lib/grid/types";
import { prisma } from "@/lib/prisma";
import { getTeamLogo } from "@/lib/team-logos";

export type ManufacturerKind = "engine" | "tyre";

export type ManufacturerTotals = {
  championshipWins: number | null;
  raceStarts: number;
  raceWins: number;
  podiums: number;
  polePositions: number;
  fastestLaps: number;
  points: number | null;
};

export type ManufacturerSeason = {
  year: number;
  position: string | null;
  raceStarts: number;
  raceWins: number;
  podiums: number;
  polePositions: number;
  points: number | null;
  teams: TeamInfo[];
};

export type ManufacturerProfile = {
  kind: ManufacturerKind;
  id: string;
  name: string;
  countryAlpha2: string | null;
  countryName: string | null;
  totals: ManufacturerTotals;
  seasons: ManufacturerSeason[];
};

type SeasonStatRow = {
  year: number;
  position_text?: string | null;
  total_race_starts: number;
  total_race_wins: number;
  total_podiums: number;
  total_pole_positions: number;
  total_points?: unknown;
};

async function loadEngine(id: string) {
  const manufacturer = await prisma.engine_manufacturer.findUnique({ where: { id } });
  if (!manufacturer) return null;
  const [seasons, links] = await Promise.all([
    prisma.season_engine_manufacturer.findMany({ where: { engine_manufacturer_id: id }, orderBy: { year: "desc" } }),
    prisma.season_entrant_engine.findMany({
      where: { engine_manufacturer_id: id },
      distinct: ["year", "constructor_id"],
    }),
  ]);
  return {
    manufacturer,
    championshipWins: manufacturer.total_championship_wins as number | null,
    points: pointsToNumber(manufacturer.total_points) as number | null,
    seasons: seasons as SeasonStatRow[],
    links: links.map(({ year, constructor_id }) => ({ year, constructor_id })),
  };
}

async function loadTyre(id: string) {
  const manufacturer = await prisma.tyre_manufacturer.findUnique({ where: { id } });
  if (!manufacturer) return null;
  const [seasons, links] = await Promise.all([
    prisma.season_tyre_manufacturer.findMany({ where: { tyre_manufacturer_id: id }, orderBy: { year: "desc" } }),
    prisma.season_entrant_tyre_manufacturer.findMany({
      where: { tyre_manufacturer_id: id },
      distinct: ["year", "constructor_id"],
    }),
  ]);
  return {
    manufacturer,
    championshipWins: null,
    points: null,
    seasons: seasons as SeasonStatRow[],
    links: links.map(({ year, constructor_id }) => ({ year, constructor_id })),
  };
}

export async function getManufacturerProfile(kind: ManufacturerKind, id: string): Promise<ManufacturerProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, `${kind}:${id}`);
  const loaded = kind === "engine" ? await loadEngine(id) : await loadTyre(id);
  if (!loaded) return null;
  const { manufacturer, seasons, links } = loaded;

  const [country, constructors] = await Promise.all([
    prisma.country.findUnique({ where: { id: manufacturer.country_id } }),
    prisma["constructor"].findMany({ where: { id: { in: [...new Set(links.map((l) => l.constructor_id))] } } }),
  ]);
  const constructorName = new Map(constructors.map((c) => [c.id, c.name]));
  const teamsByYear = Map.groupBy(links, (link) => link.year);

  return {
    kind,
    id: manufacturer.id,
    name: manufacturer.name,
    countryAlpha2: country?.alpha2_code ?? null,
    countryName: country?.name ?? null,
    totals: {
      championshipWins: loaded.championshipWins,
      raceStarts: manufacturer.total_race_starts,
      raceWins: manufacturer.total_race_wins,
      podiums: manufacturer.total_podiums,
      polePositions: manufacturer.total_pole_positions,
      fastestLaps: manufacturer.total_fastest_laps,
      points: loaded.points,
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
            name: constructorName.get(link.constructor_id) ?? link.constructor_id,
            logoPath: logo?.src ?? null,
            lightLogo: logo?.light ?? false,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    })),
  };
}
