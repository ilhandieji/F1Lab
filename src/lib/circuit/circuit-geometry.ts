import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import { prisma } from "@/lib/prisma";

export type CircuitGeometry = { coordinates: Array<[number, number]>; lengthM: number | null };

export async function getCircuitGeometry(circuitId: string): Promise<CircuitGeometry | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.wiki, entityTag.circuit(circuitId));
  const row = await prisma.circuit_geometry.findUnique({ where: { circuit_id: circuitId } });
  const geo = row?.geojson as { type?: string; coordinates?: unknown } | undefined;
  if (!geo || geo.type !== "LineString" || !Array.isArray(geo.coordinates)) return null;
  const coordinates = geo.coordinates.filter(
    (p): p is [number, number] => Array.isArray(p) && typeof p[0] === "number" && typeof p[1] === "number",
  );
  return coordinates.length > 2 ? { coordinates, lengthM: row?.length_m ?? null } : null;
}
