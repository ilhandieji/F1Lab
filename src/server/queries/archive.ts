import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import { isEntityId } from "@/lib/entity-id";
import type { LandingData } from "@/lib/landing/types";
import type { ManufacturerKind, ManufacturerProfile } from "@/lib/manufacturer/types";
import type { AllTimeRecords } from "@/lib/records/types";
import { services } from "@/server/container";

export async function getAllTimeRecords(): Promise<AllTimeRecords> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db);
  return services().records.getAllTime();
}

export async function getLandingData(): Promise<LandingData> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, CACHE_TAGS.laps);
  return services().landing.getLandingData();
}

/** Engine or tyre manufacturer, or null for unknown ids. */
export async function getManufacturerProfile(kind: ManufacturerKind, id: string): Promise<ManufacturerProfile | null> {
  return isEntityId(id) ? cachedManufacturerProfile(kind, id) : null;
}

async function cachedManufacturerProfile(kind: ManufacturerKind, id: string): Promise<ManufacturerProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag[kind](id));
  return services().manufacturers.getProfile(kind, id);
}

/** Every public archive path (without locale prefix). */
export async function getSitemapPaths(): Promise<string[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.f1db);
  return services().sitemap.getPaths();
}
