import "server-only";
import { Repository, uniqueIds } from "./repository";

/** Openly licensed images (f1lab.media_asset) and Wikipedia summaries (f1lab.entity_wiki). */
export class MediaRepository extends Repository {
  async primaryImage(kind: string, id: string, role: string) {
    return this.db.media_asset.findFirst({
      where: { entity_kind: kind, entity_id: id, role },
      orderBy: [{ is_preferred: "desc" }, { quality_score: "desc" }],
    });
  }

  async allImages() {
    return this.db.media_asset.findMany({
      orderBy: [{ entity_kind: "asc" }, { entity_id: "asc" }, { role: "asc" }, { quality_score: "desc" }],
    });
  }

  /** Best car photo per constructor, with the team name. */
  async teamPhotos(constructorIds: Iterable<string>) {
    const ids = uniqueIds(constructorIds);
    if (ids.length === 0) return { photos: [], names: new Map<string, string>() };
    const [photos, names] = await Promise.all([
      this.db.media_asset.findMany({
        where: { entity_kind: "constructor", role: "photo", entity_id: { in: ids } },
        orderBy: [{ is_preferred: "desc" }, { quality_score: "desc" }],
      }),
      this.constructorNames(ids),
    ]);
    return { photos, names };
  }

  async wiki(kind: string, id: string) {
    return this.db.entity_wiki.findUnique({ where: { entity_kind_entity_id: { entity_kind: kind, entity_id: id } } });
  }
}

export type MediaAssetRow = NonNullable<Awaited<ReturnType<MediaRepository["primaryImage"]>>>;
