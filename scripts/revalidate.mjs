/**
 * Invalidate cached pages after a sync.
 *
 * Usage:
 *   node scripts/revalidate.mjs f1db
 *   node scripts/revalidate.mjs laps race:1150 --site=https://example.com
 *
 * Needs REVALIDATE_SECRET (same value as on the server) and SITE_URL or --site.
 */
import "dotenv/config";
import { parseArgs, requireEnv } from "./lib/args.mjs";

const args = parseArgs();
const site = (typeof args.site === "string" ? args.site : requireEnv("SITE_URL")).replace(/\/+$/, "");
const siteUrl = new URL(site);
const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(siteUrl.hostname);
// The bearer secret must never travel in clear text.
if (siteUrl.protocol !== "https:" && !isLocalhost) {
  throw new Error(`Refusing to send REVALIDATE_SECRET to ${siteUrl.origin}: use https`);
}
const tags = args._;
if (tags.length === 0) throw new Error("Pass at least one cache tag, e.g. f1db");

const response = await fetch(`${site}/api/revalidate`, {
  method: "POST",
  headers: {
    authorization: `Bearer ${requireEnv("REVALIDATE_SECRET")}`,
    "content-type": "application/json",
  },
  body: JSON.stringify({ tags }),
});
const body = await response.json().catch(() => null);
console.log(response.status, body);
if (!response.ok) process.exitCode = 1;
