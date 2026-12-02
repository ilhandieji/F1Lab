/**
 * Public URL of a static data file (Parquet, telemetry, manifests) in object storage.
 * Read lazily so tests can change the variable. NEXT_PUBLIC_* is inlined at build time.
 */
export function dataFileUrl(path: string | null | undefined): string | null {
  const base = process.env.NEXT_PUBLIC_DATA_BASE_URL?.trim().replace(/\/+$/, "");
  const key = path?.trim().replace(/^\/+/, "");
  if (!base || !key) return null;
  return `${base}/${key}`;
}
