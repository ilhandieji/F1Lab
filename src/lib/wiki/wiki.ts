import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { prisma } from "@/lib/prisma";

export type WikiEntityKind = "driver" | "constructor" | "circuit";

export type EntityWiki = {
  wikidataQid: string | null;
  enTitle: string | null;
  faTitle: string | null;
  summaryEn: string | null;
  summaryFa: string | null;
};

export async function getEntityWiki(kind: WikiEntityKind, id: string): Promise<EntityWiki | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.wiki, `${kind}:${id}`);
  const row = await prisma.entity_wiki.findUnique({ where: { entity_kind_entity_id: { entity_kind: kind, entity_id: id } } });
  if (!row) return null;
  return {
    wikidataQid: row.wikidata_qid,
    enTitle: row.enwiki_title,
    faTitle: row.fawiki_title,
    summaryEn: row.summary_en,
    summaryFa: row.summary_fa,
  };
}

export function wikipediaUrl(lang: "en" | "fa", title: string) {
  return `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}
