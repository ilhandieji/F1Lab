/** Pure helpers for the Wikipedia / Wikidata enrichment. */

/** "https://en.wikipedia.org/wiki/Nino_Farina" -> "Nino Farina"; null for non-enwiki links. */
export function enwikiTitleFromUrl(url) {
  const match = /^https?:\/\/en\.wikipedia\.org\/wiki\/(.+)$/.exec(String(url ?? "").trim());
  if (!match) return null;
  try {
    return decodeURIComponent(match[1].split("#")[0]).replace(/_/g, " ");
  } catch {
    return null;
  }
}

/** Splits a list into chunks of `size`. */
export function chunk(items, size) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Trims a Wikipedia extract to whole sentences within `max` characters. */
export function trimSummary(text, max = 900) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean || null;
  const cut = clean.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("。"), cut.lastIndexOf(". "));
  return (lastStop > max / 2 ? cut.slice(0, lastStop + 1) : `${cut.trimEnd()}…`).trim();
}
