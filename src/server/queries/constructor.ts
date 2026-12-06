import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import type { ConstructorProfile, ConstructorSearchHit, ConstructorSeasonView } from "@/lib/constructor/types";
import { isEntityId } from "@/lib/entity-id";
import { services } from "@/server/container";

/** Constructor profile, or null for unknown ids. Invalid ids never reach the cache or the database. */
export async function getConstructorProfile(constructorId: string): Promise<ConstructorProfile | null> {
  return isEntityId(constructorId) ? cachedConstructorProfile(constructorId) : null;
}

async function cachedConstructorProfile(constructorId: string): Promise<ConstructorProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.constructor(constructorId));
  return services().constructorProfiles.getProfile(constructorId);
}

export async function getConstructorSeasonView(
  constructorId: string,
  year: number,
  constructorName: string,
): Promise<ConstructorSeasonView> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.constructor(constructorId), entityTag.season(year));
  return services().constructorSeasons.getSeason(constructorId, year, constructorName);
}

export async function searchConstructors(query: string): Promise<ConstructorSearchHit[]> {
  return services().constructorSearch.search(query);
}
