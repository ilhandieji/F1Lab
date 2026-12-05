import { prisma } from "@/lib/prisma";
import { licensedMediaUrl } from "@/lib/media/media-url";
import {
  resolveDriverPortraitUrl,
  type DriverPortraitRecord,
} from "./driver-photos";

export type DriverPortraitMap = Map<string, DriverPortraitRecord[]>;

/** Openly licensed portraits (f1lab.media_asset) for these drivers, as portrait records. */
export async function getLicensedPortraits(ids: readonly string[]): Promise<DriverPortraitMap> {
  const map: DriverPortraitMap = new Map();
  if (ids.length === 0) return map;
  const rows = await prisma.media_asset.findMany({
    where: { entity_kind: "driver", role: "portrait", entity_id: { in: [...ids] } },
    orderBy: [{ is_preferred: "desc" }, { quality_score: "desc" }],
  });
  for (const row of rows) {
    const list = map.get(row.entity_id) ?? [];
    list.push({
      seasonKey: row.season_key,
      objectKey: "",
      url: licensedMediaUrl(row.object_key, row.remote_url),
      licensed: true,
      preferred: row.is_preferred,
      credit: { text: row.credit_text, pageUrl: row.source_page_url },
    });
    map.set(row.entity_id, list);
  }
  return map;
}

export async function getPortraitMapForDriverIds(ids: string[]): Promise<DriverPortraitMap> {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (uniqueIds.length === 0) return new Map();

  const [rows, licensed] = await Promise.all([
    prisma.driver_portrait.findMany({
      where: { driver_id: { in: uniqueIds } },
      select: { driver_id: true, season_key: true, object_key: true },
    }),
    getLicensedPortraits(uniqueIds),
  ]);

  const map: DriverPortraitMap = new Map();
  for (const row of rows) {
    const list = map.get(row.driver_id) ?? [];
    list.push({ seasonKey: row.season_key, objectKey: row.object_key });
    map.set(row.driver_id, list);
  }
  for (const [driverId, records] of licensed) {
    map.set(driverId, [...(map.get(driverId) ?? []), ...records]);
  }
  return map;
}

export function portraitUrlFromMap(
  map: DriverPortraitMap,
  driverId: string,
  season: number | null,
): string | null {
  return resolveDriverPortraitUrl(map.get(driverId) ?? [], season);
}
