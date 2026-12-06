import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import type { RaceDriverRef, RaceLapData, RaceWeather, RaceWeekend } from "@/lib/race/types";
import { services } from "@/server/container";

export async function getRaceWeekend(year: number, round: number): Promise<RaceWeekend | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.season(year));
  const weekend = await services().raceWeekends.getWeekend(year, round);
  if (weekend) cacheTag(entityTag.race(weekend.id));
  return weekend;
}

export async function getRaceWeather(raceId: number, session?: string): Promise<RaceWeather | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.weather, entityTag.race(raceId));
  return services().raceLaps.getWeather(raceId, session);
}

/** Which lap-data views exist for a race, without loading the rows. */
export async function getRaceLapAvailability(raceId: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.laps, entityTag.race(raceId));
  return services().raceLaps.getAvailability(raceId);
}

export async function getRaceLapData(
  raceId: number,
  raceLaps: number,
  drivers: readonly RaceDriverRef[],
): Promise<RaceLapData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.laps, entityTag.race(raceId));
  return services().raceLaps.getLapData(raceId, raceLaps, drivers);
}
