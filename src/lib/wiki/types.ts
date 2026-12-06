export type WikiEntityKind = "driver" | "constructor" | "circuit";

export type EntityWiki = {
  wikidataQid: string | null;
  enTitle: string | null;
  faTitle: string | null;
  summaryEn: string | null;
  summaryFa: string | null;
};
