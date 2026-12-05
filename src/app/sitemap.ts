import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { env } from "@/lib/env";
import { getSitemapPaths } from "@/lib/seo/sitemap-entries";

const FALLBACK_ORIGIN = "http://localhost:3000";

/** English at the root (as-needed prefix), Persian under /fa, with hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = env.SITE_URL ?? FALLBACK_ORIGIN;
  const paths = await getSitemapPaths();
  return paths.map((path) => ({
    url: `${origin}${path || "/"}`,
    alternates: { languages: { en: `${origin}${path || "/"}`, fa: `${origin}/fa${path}` } },
  }));
}
