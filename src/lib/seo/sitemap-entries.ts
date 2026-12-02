import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { prisma } from "@/lib/prisma";

/** Every public archive path (without locale prefix). */
export async function getSitemapPaths(): Promise<string[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.f1db);
  const [seasons, races, drivers, constructors, circuits] = await Promise.all([
    prisma.season.findMany({ select: { year: true } }),
    prisma.race.findMany({ where: { date: { lte: new Date() } }, select: { year: true, round: true } }),
    prisma.driver.findMany({ select: { id: true } }),
    prisma["constructor"].findMany(),
    prisma.circuit.findMany({ select: { id: true } }),
  ]);
  return [
    "",
    "/circuit",
    "/records",
    "/playground",
    "/points",
    "/credits",
    ...seasons.map((s) => `/grid/${s.year}`),
    ...races.map((r) => `/race/${r.year}/${r.round}`),
    ...drivers.map((d) => `/driver/${d.id}`),
    ...constructors.map((c) => `/constructor/${c.id}`),
    ...circuits.map((c) => `/circuit/${c.id}`),
  ];
}
