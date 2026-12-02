/**
 * Public driver portraits are stored by F1DB `driver.id`.
 * `objectKey` is the object-storage key, for example `drivers/max-verstappen/2026/portrait.webp`.
 * The public origin comes from `NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL`.
 */

export const DEFAULT_PORTRAIT_SEASON_KEY = "default";

export type PortraitCredit = {
  /** Author · licence · file, as required by CC BY / BY-SA. */
  text: string;
  pageUrl: string;
};

export type DriverPortraitRecord = {
  seasonKey: string;
  /** Object-storage key of an uploaded portrait; empty for a licensed image served from `url`. */
  objectKey: string;
  /** Absolute URL of an openly licensed image (Wikimedia Commons or its mirror). */
  url?: string | null;
  licensed?: boolean;
  preferred?: boolean;
  credit?: PortraitCredit | null;
};

/**
 * Picks the portrait for a season. Order, for the exact season and then the default key:
 * a preferred licensed image, then the uploaded portrait. A non-preferred licensed image is used
 * only when nothing else exists for either key. Never another year's portrait.
 * A null season skips the exact match.
 */
export function selectDriverPortrait(
  portraits: readonly DriverPortraitRecord[],
  season: number | null,
): DriverPortraitRecord | null {
  const keys = season !== null ? [String(season), DEFAULT_PORTRAIT_SEASON_KEY] : [DEFAULT_PORTRAIT_SEASON_KEY];
  for (const key of keys) {
    const preferred = portraits.find((p) => p.seasonKey === key && p.licensed && p.preferred);
    if (preferred) return preferred;
    const uploaded = portraits.find((p) => p.seasonKey === key && !p.licensed);
    if (uploaded) return uploaded;
  }
  for (const key of keys) {
    const fallback = portraits.find((p) => p.seasonKey === key && p.licensed);
    if (fallback) return fallback;
  }
  return null;
}

export function selectDriverPortraitObjectKey(
  portraits: readonly DriverPortraitRecord[],
  season: number | null,
): string | null {
  return selectDriverPortrait(portraits, season)?.objectKey || null;
}

export function portraitRecordUrl(record: DriverPortraitRecord | null): string | null {
  if (!record) return null;
  return record.url ?? driverPortraitUrl(record.objectKey);
}

export function driverPortraitUrl(objectKey: string | null | undefined): string | null {
  const base = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "");
  const key = objectKey?.trim().replace(/^\/+/, "");
  if (!base || !key) return null;
  return `${base}/${key}`;
}

export function resolveDriverPortraitUrl(
  portraits: readonly DriverPortraitRecord[],
  season: number | null,
): string | null {
  return portraitRecordUrl(selectDriverPortrait(portraits, season));
}

export function driverDisplayInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}
