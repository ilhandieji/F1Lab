import "server-only";
import { resolveDriverPortraitUrl, type DriverPortraitRecord } from "@/lib/driver/driver-photos";
import { licensedMediaUrl } from "@/lib/media/media-url";
import { Repository, uniqueIds } from "./repository";

/** Portrait records per driver id: uploaded `driver_portrait` rows plus licensed images. */
export class PortraitMap {
  private readonly byDriver: Map<string, DriverPortraitRecord[]>;

  constructor(byDriver: Map<string, DriverPortraitRecord[]> = new Map()) {
    this.byDriver = byDriver;
  }

  records(driverId: string): DriverPortraitRecord[] {
    return this.byDriver.get(driverId) ?? [];
  }

  /** Portrait URL for a season, or the default portrait when `season` is null. */
  url(driverId: string, season: number | null): string | null {
    return resolveDriverPortraitUrl(this.records(driverId), season);
  }
}

export class PortraitRepository extends Repository {
  /** Openly licensed portraits (f1lab.media_asset), best first. */
  async licensedPortraits(driverIds: Iterable<string>): Promise<Map<string, DriverPortraitRecord[]>> {
    const ids = uniqueIds(driverIds);
    const map = new Map<string, DriverPortraitRecord[]>();
    if (ids.length === 0) return map;
    const rows = await this.db.media_asset.findMany({
      where: { entity_kind: "driver", role: "portrait", entity_id: { in: ids } },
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

  /** Uploaded and licensed portraits for these drivers. */
  async portraitMap(driverIds: Iterable<string>): Promise<PortraitMap> {
    const ids = uniqueIds(driverIds);
    if (ids.length === 0) return new PortraitMap();

    const [rows, licensed] = await Promise.all([
      this.db.driver_portrait.findMany({
        where: { driver_id: { in: ids } },
        select: { driver_id: true, season_key: true, object_key: true },
      }),
      this.licensedPortraits(ids),
    ]);

    const map = new Map<string, DriverPortraitRecord[]>();
    for (const row of rows) {
      const list = map.get(row.driver_id) ?? [];
      list.push({ seasonKey: row.season_key, objectKey: row.object_key });
      map.set(row.driver_id, list);
    }
    for (const [driverId, records] of licensed) {
      map.set(driverId, [...(map.get(driverId) ?? []), ...records]);
    }
    return new PortraitMap(map);
  }
}
