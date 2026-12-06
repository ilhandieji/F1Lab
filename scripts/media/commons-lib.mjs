/** Pure helpers for the Wikimedia Commons image pipeline. */

const ACCEPTED = [
  /^cc0\b/i,
  /^public domain\b/i,
  /^pd\b/i,
  /^pd-/i,
  /^cc[ -]by(-sa)?[ -]\d(\.\d)?\b/i,
  /^cc[ -]by(-sa)?$/i,
  /^attribution\b/i,
];
const REJECTED = /\b(nc|nd|non-?commercial|no derivatives|fair use|non-free|copyrighted free use with restrictions)\b/i;

/** True when the Commons licence allows reuse on a non-commercial site with attribution. */
export function isAcceptedLicense(shortName) {
  const name = String(shortName ?? "").trim();
  if (!name || REJECTED.test(name)) return false;
  return ACCEPTED.some((pattern) => pattern.test(name));
}

/** Commons extmetadata values are HTML; keep the text. */
export function stripHtml(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Photo: {author} · {licence}" style credit line required by CC BY / BY-SA. */
export function creditText({ author, license, fileTitle }) {
  const who = author ? author.slice(0, 200) : "Unknown author";
  return `${who} · ${license} · Wikimedia Commons (${fileTitle.replace(/^File:/, "")})`;
}

/** Wikidata claim values for a property, with the point-in-time (P585) year when present. */
export function claimFiles(entity, property) {
  const claims = entity?.claims?.[property] ?? [];
  return claims
    .filter((claim) => claim.rank !== "deprecated" && claim.mainsnak?.datavalue?.value)
    .map((claim) => {
      const time = claim.qualifiers?.P585?.[0]?.datavalue?.value?.time;
      const year = typeof time === "string" ? /^[+-](\d{4})/.exec(time)?.[1] ?? null : null;
      return { file: `File:${claim.mainsnak.datavalue.value}`, year, preferred: claim.rank === "preferred" };
    });
}

/**
 * Rough quality score: resolution, a portrait aspect for portraits, and Wikidata's preferred rank.
 * Used only to order alternatives; the chosen image can always be forced in data/overrides/media.json.
 */
export function qualityScore({ width, height, role, preferredRank }) {
  if (!width || !height) return 0;
  let score = Math.min(40, Math.round(Math.min(width, height) / 25));
  if (role === "portrait") score += height >= width ? 20 : 0;
  if (role === "logo") score += 10;
  if (preferredRank) score += 15;
  return score;
}

const COMMONS_UPLOAD = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//;

/** Image URLs come from the Commons API; only download from the Commons upload host. */
export function assertCommonsUploadUrl(value) {
  const url = String(value ?? "");
  if (!COMMONS_UPLOAD.test(url)) throw new Error(`Refusing to download a non-Commons URL: ${url}`);
  return url;
}
