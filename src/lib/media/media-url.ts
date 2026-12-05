/** Mirrored object-storage copy when it exists, else the Commons thumbnail. */
export function licensedMediaUrl(objectKey: string | null, remoteUrl: string): string {
  const base = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "");
  return objectKey && base ? `${base}/${objectKey.replace(/^\/+/, "")}` : remoteUrl;
}

const COMMONS_THUMB = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/.+\/)(\d+)px-([^/?]+)(\?.*)?$/;
/** Thumbnail widths Wikimedia serves without rendering on demand. */
const COMMONS_STEPS = [120, 250, 330, 500, 960, 1280, 1920];

export function isCommonsUrl(url: string | null | undefined): boolean {
  return Boolean(url && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url));
}

/**
 * Same Commons thumbnail at a standard width close to `width`. Commons images skip the
 * Next optimiser (the server cannot always reach Wikimedia) and are sized here instead.
 */
export function commonsThumbUrl(url: string, width: number): string {
  const match = COMMONS_THUMB.exec(url);
  if (!match) return url;
  const step = COMMONS_STEPS.find((w) => w >= width) ?? COMMONS_STEPS.at(-1)!;
  return `${match[1]}${step}px-${match[3]}`;
}
