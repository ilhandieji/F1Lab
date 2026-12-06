/**
 * Cache tag names. Every "use cache" function tags its data with these so
 * scripts can invalidate it through POST /api/revalidate after a sync.
 */
export const CACHE_TAGS = {
  /** Everything read from the imported F1DB tables. Invalidate after scripts/f1db-update.mjs. */
  f1db: "f1db",
  /** driver_portrait rows and licensed media assets. */
  portraits: "portraits",
  media: "media",
  /** Data written by scripts/ingest into the f1lab schema. */
  laps: "laps",
  weather: "weather",
  wiki: "wiki",
} as const;

export const entityTag = {
  driver: (id: string) => `driver:${id}`,
  constructor: (id: string) => `constructor:${id}`,
  season: (year: number) => `season:${year}`,
  race: (raceId: number) => `race:${raceId}`,
  circuit: (id: string) => `circuit:${id}`,
  engine: (id: string) => `engine:${id}`,
  tyre: (id: string) => `tyre:${id}`,
} as const;

/** Shape of every F1DB entity id (drivers, constructors, circuits, manufacturers). */
export const ENTITY_ID_PATTERN = /^[a-z0-9-]{1,100}$/;

const ENTITY_TAG = new RegExp(
  `^(driver|constructor|circuit|engine|tyre):${ENTITY_ID_PATTERN.source.slice(1, -1)}$|^(season|race):[0-9]{1,5}$`,
);
const KNOWN_TAGS = new Set<string>(Object.values(CACHE_TAGS));

/** True for tags this app assigns, so the revalidate route rejects anything else. */
export function isKnownCacheTag(tag: string): boolean {
  return KNOWN_TAGS.has(tag) || ENTITY_TAG.test(tag);
}
