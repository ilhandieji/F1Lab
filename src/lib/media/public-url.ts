/**
 * Public object storage (driver portraits, country flags, mirrored Commons images).
 * `NEXT_PUBLIC_*` values are inlined at build time, so the variable is read by its literal name.
 */
export function mediaBaseUrl(): string | null {
  return process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "") || null;
}

/** Public URL of an object key, or null when storage is not configured or the key is empty. */
export function mediaObjectUrl(objectKey: string | null | undefined): string | null {
  const base = mediaBaseUrl();
  const key = objectKey?.trim().replace(/^\/+/, "");
  return base && key ? `${base}/${key}` : null;
}

/** Country flags live in object storage as `flags/{alpha2}.svg`. */
export function countryFlagUrl(alpha2: string | null | undefined): string | null {
  const code = alpha2?.trim().toLowerCase();
  if (!code || !/^[a-z]{2}$/.test(code)) return null;
  return mediaObjectUrl(`flags/${code}.svg`);
}
