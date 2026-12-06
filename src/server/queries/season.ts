import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import type { SeasonCalendar, SeasonGrid } from "@/lib/grid/types";
import { services } from "@/server/container";

/** Cached standings and timeline, without portraits. */
async function cachedSeasonGrid(year: number): Promise<SeasonGrid> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.season(year));
  return services().seasonGrids.getGrid(year);
}

/**
 * Grid page view-model: standings from cache, portraits always from the database, so new
 * `driver_portrait` rows show up without waiting for the grid cache to expire.
 */
export async function getSeasonGrid(year: number): Promise<SeasonGrid> {
  return services().seasonGrids.withPortraits(await cachedSeasonGrid(year));
}

export async function getSeasonCalendar(year: number): Promise<SeasonCalendar> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.season(year));
  return services().seasonCalendars.getCalendar(year);
}
