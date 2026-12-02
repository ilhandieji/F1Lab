/** Mirrored object-storage copy when it exists, else the Commons thumbnail. */
export function licensedMediaUrl(objectKey: string | null, remoteUrl: string): string {
  const base = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "");
  return objectKey && base ? `${base}/${objectKey.replace(/^\/+/, "")}` : remoteUrl;
}
