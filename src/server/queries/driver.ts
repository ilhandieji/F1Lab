import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import type { DriverProfile, DriverSearchHit, DriverSeasonView } from "@/lib/driver/types";
import { isEntityId } from "@/lib/entity-id";
import { services } from "@/server/container";

/** Driver profile, or null for unknown ids. Invalid ids never reach the cache or the database. */
export async function getDriverProfile(driverId: string): Promise<DriverProfile | null> {
  return isEntityId(driverId) ? cachedDriverProfile(driverId) : null;
}

async function cachedDriverProfile(driverId: string): Promise<DriverProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, CACHE_TAGS.portraits, CACHE_TAGS.media, entityTag.driver(driverId));
  return services().driverProfiles.getProfile(driverId);
}

export async function getDriverSeasonView(driverId: string, year: number): Promise<DriverSeasonView> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.driver(driverId), entityTag.season(year));
  return services().driverSeasons.getSeason(driverId, year);
}

export async function searchDrivers(query: string): Promise<DriverSearchHit[]> {
  return services().driverSearch.search(query);
}
