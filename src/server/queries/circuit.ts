import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import type { CircuitGeometry, CircuitProfile, CircuitSearchHit, CircuitSummary } from "@/lib/circuit/types";
import { isEntityId } from "@/lib/entity-id";
import { services } from "@/server/container";

/** Circuit profile, or null for unknown ids. Invalid ids never reach the cache or the database. */
export async function getCircuitProfile(circuitId: string): Promise<CircuitProfile | null> {
  return isEntityId(circuitId) ? cachedCircuitProfile(circuitId) : null;
}

async function cachedCircuitProfile(circuitId: string): Promise<CircuitProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.circuit(circuitId));
  return services().circuits.getProfile(circuitId);
}

export async function getCircuitList(): Promise<CircuitSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db);
  return services().circuits.getList();
}

export async function getCircuitGeometry(circuitId: string): Promise<CircuitGeometry | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.wiki, entityTag.circuit(circuitId));
  return services().circuits.getGeometry(circuitId);
}

export async function searchCircuits(query: string): Promise<CircuitSearchHit[]> {
  return services().circuits.search(query);
}
