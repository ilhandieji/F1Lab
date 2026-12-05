import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { prisma } from "@/lib/prisma";
import { licensedMediaUrl } from "./media-url";

export type LicensedImage = {
  entityKind: string;
  entityId: string;
  role: string;
  url: string;
  width: number | null;
  height: number | null;
  fileTitle: string;
  pageUrl: string;
  license: string;
  licenseUrl: string | null;
  author: string | null;
  credit: string;
};

type MediaRow = Awaited<ReturnType<typeof prisma.media_asset.findMany>>[number];

function toImage(row: MediaRow): LicensedImage {
  return {
    entityKind: row.entity_kind,
    entityId: row.entity_id,
    role: row.role,
    url: licensedMediaUrl(row.object_key, row.remote_url),
    width: row.width,
    height: row.height,
    fileTitle: row.file_title,
    pageUrl: row.source_page_url,
    license: row.license_code,
    licenseUrl: row.license_url,
    author: row.author,
    credit: row.credit_text,
  };
}

/** Best licensed image of a role for one entity (preferred first, then quality). */
export async function getPrimaryImage(kind: string, id: string, role: string): Promise<LicensedImage | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media, `${kind}:${id}`);
  const row = await prisma.media_asset.findFirst({
    where: { entity_kind: kind, entity_id: id, role },
    orderBy: [{ is_preferred: "desc" }, { quality_score: "desc" }],
  });
  return row ? toImage(row) : null;
}

/** Every licensed image shown on the site, for the credits page. */
export async function getCreditedImages(): Promise<LicensedImage[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.media);
  const rows = await prisma.media_asset.findMany({
    orderBy: [{ entity_kind: "asc" }, { entity_id: "asc" }, { role: "asc" }, { quality_score: "desc" }],
  });
  return rows.map(toImage);
}
