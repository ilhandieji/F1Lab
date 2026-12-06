import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import type { LicensedImage, TeamBackdrop } from "@/lib/media/types";
import type { EntityWiki, WikiEntityKind } from "@/lib/wiki/types";
import { services } from "@/server/container";

type MediaEntityKind = "driver" | "constructor" | "circuit";

/** Best licensed image of a role for one entity (preferred first, then quality). */
export async function getPrimaryImage(kind: MediaEntityKind, id: string, role: string): Promise<LicensedImage | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, entityTag[kind](id));
  return services().media.getPrimaryImage(kind, id, role);
}

/** Every licensed image shown on the site, for the credits page. */
export async function getCreditedImages(): Promise<LicensedImage[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media);
  return services().media.getCreditedImages();
}

export async function getEntityWiki(kind: WikiEntityKind, id: string): Promise<EntityWiki | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.wiki, entityTag[kind](id));
  return services().media.getWiki(kind, id);
}

export async function getDriverSeasonBackdrops(driverId: string): Promise<Record<number, TeamBackdrop>> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, CACHE_TAGS.f1db, entityTag.driver(driverId));
  return services().media.getDriverSeasonBackdrops(driverId);
}

export async function getTeamBackdrop(constructorId: string): Promise<TeamBackdrop | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, entityTag.constructor(constructorId));
  return services().media.getTeamBackdrop(constructorId);
}

export async function getSeasonBackdrop(year: number): Promise<TeamBackdrop | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, CACHE_TAGS.f1db, entityTag.season(year));
  return services().media.getSeasonBackdrop(year);
}
