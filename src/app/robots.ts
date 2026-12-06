import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { env } from "@/server/config/env";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const origin = env.SITE_URL ?? "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${origin}/sitemap.xml`,
  };
}
