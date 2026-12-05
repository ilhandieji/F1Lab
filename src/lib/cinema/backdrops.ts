import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import { licensedMediaUrl } from "@/lib/media/media-url";
import { prisma } from "@/lib/prisma";

/** A licensed photograph of a team's car, used as a page backdrop. */
export type TeamBackdrop = {
  src: string;
  credit: string;
  pageUrl: string;
  teamId: string;
  teamName: string;
};

async function teamPhotos(constructorIds: string[]): Promise<Map<string, TeamBackdrop>> {
  if (constructorIds.length === 0) return new Map();
  const [rows, constructors] = await Promise.all([
    prisma.media_asset.findMany({
      where: { entity_kind: "constructor", role: "photo", entity_id: { in: constructorIds } },
      orderBy: [{ is_preferred: "desc" }, { quality_score: "desc" }],
    }),
    prisma["constructor"].findMany({ where: { id: { in: constructorIds } } }),
  ]);
  const names = new Map(constructors.map((c) => [c.id, c.name]));
  const out = new Map<string, TeamBackdrop>();
  for (const row of rows) {
    if (out.has(row.entity_id)) continue;
    out.set(row.entity_id, {
      src: licensedMediaUrl(row.object_key, row.remote_url),
      credit: row.credit_text,
      pageUrl: row.source_page_url,
      teamId: row.entity_id,
      teamName: names.get(row.entity_id) ?? row.entity_id,
    });
  }
  return out;
}

/**
 * For each season of a driver's career, a photo of the team they raced for most that year,
 * so a driver page never shows another team's car. Seasons without a team photo are left out.
 */
export async function getDriverSeasonBackdrops(driverId: string): Promise<Record<number, TeamBackdrop>> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, CACHE_TAGS.f1db, entityTag.driver(driverId));
  const results = await prisma.race_data.findMany({ where: { driver_id: driverId, type: "RACE_RESULT" } });
  const races = await prisma.race.findMany({
    where: { id: { in: [...new Set(results.map((r) => r.race_id))] } },
    select: { id: true, year: true },
  });
  const yearOf = new Map(races.map((r) => [r.id, r.year]));
  const counts = new Map<number, Map<string, number>>();
  for (const r of results) {
    const year = yearOf.get(r.race_id);
    if (year === undefined) continue;
    const byTeam = counts.get(year) ?? new Map<string, number>();
    byTeam.set(r.constructor_id, (byTeam.get(r.constructor_id) ?? 0) + 1);
    counts.set(year, byTeam);
  }
  const mainTeam = new Map<number, string>();
  for (const [year, byTeam] of counts) {
    mainTeam.set(year, [...byTeam].sort((a, b) => b[1] - a[1])[0]![0]);
  }
  const photos = await teamPhotos([...new Set(mainTeam.values())]);
  const out: Record<number, TeamBackdrop> = {};
  for (const [year, teamId] of mainTeam) {
    const photo = photos.get(teamId);
    if (photo) out[year] = photo;
  }
  return out;
}

/** The team's own photo, if Commons has one. */
export async function getTeamBackdrop(constructorId: string): Promise<TeamBackdrop | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, entityTag.constructor(constructorId));
  return (await teamPhotos([constructorId])).get(constructorId) ?? null;
}

/** Photo of the team that won the most races in a season (the season's defining car). */
export async function getSeasonBackdrop(year: number): Promise<TeamBackdrop | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, CACHE_TAGS.f1db, entityTag.season(year));
  const races = await prisma.race.findMany({ where: { year }, select: { id: true } });
  const winners = await prisma.race_data.findMany({
    where: { race_id: { in: races.map((r) => r.id) }, type: "RACE_RESULT", position_number: 1 },
  });
  const wins = new Map<string, number>();
  for (const w of winners) wins.set(w.constructor_id, (wins.get(w.constructor_id) ?? 0) + 1);
  const ranked = [...wins].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const photos = await teamPhotos(ranked.slice(0, 3));
  for (const id of ranked) {
    const photo = photos.get(id);
    if (photo) return photo;
  }
  return null;
}
