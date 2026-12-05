/**
 * Audit images for every driver, constructor and circuit and write reports/image-audit.csv:
 *   - which drivers have an uploaded portrait, a licensed (Commons) image, both, or nothing
 *   - uploaded portraits whose URL does not load (HTTP HEAD)
 *   - constructors without any logo, circuits without a photo
 * Uploaded portraits and local logos carry no licence record; they are listed as "unverified licence".
 *
 * Usage: node scripts/media/image-audit.mjs [--no-head] [--out=reports/image-audit.csv]
 */
import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../lib/args.mjs";
import { createPool } from "../lib/db.mjs";
import { createHttpClient } from "../lib/http.mjs";
import { mapPool } from "../lib/pool.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = parseArgs();
const out = path.resolve(typeof args.out === "string" ? args.out : "reports/image-audit.csv");
const base = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "");
const http = createHttpClient({ minIntervalMs: 0, maxRetries: 1, timeoutMs: 15_000 });
const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

async function localLogoIds() {
  const source = await readFile(path.join(repoRoot, "src/lib/team-logos.ts"), "utf8");
  const start = source.indexOf("defineTeamLogoPaths({");
  const block = source.slice(start, source.indexOf("});", start));
  return new Set([...block.matchAll(/^\s{2}"?([a-z0-9-]+)"?\s*:/gm)].map((m) => m[1]));
}

const pool = createPool();
try {
  const [drivers, constructors, circuits, portraits, media] = await Promise.all([
    pool.query("SELECT id, name FROM public.driver ORDER BY id"),
    pool.query("SELECT id, name FROM public.constructor ORDER BY id"),
    pool.query("SELECT id, name FROM public.circuit ORDER BY id"),
    pool.query("SELECT driver_id, season_key, object_key FROM public.driver_portrait"),
    pool.query("SELECT entity_kind, entity_id, role, is_preferred, license_code FROM f1lab.media_asset"),
  ]);
  const logos = await localLogoIds();
  const portraitsByDriver = Map.groupBy(portraits.rows, (p) => p.driver_id);
  const mediaByKey = Map.groupBy(media.rows, (m) => `${m.entity_kind}:${m.entity_id}:${m.role}`);

  const broken = new Set();
  if (!args.noHead && base) {
    await mapPool(portraits.rows, 12, async (row) => {
      try {
        await http.request(`${base}/${row.object_key}`, { method: "HEAD" });
      } catch {
        broken.add(`${row.driver_id}|${row.season_key}`);
      }
    });
  }

  const lines = ["kind,id,name,status,uploaded_or_local,licensed,preferred_licensed,broken_uploads,notes"];
  const summary = {};
  const add = (kind, id, name, status, uploaded, licensed, preferred, brokenCount, notes) => {
    summary[`${kind}:${status}`] = (summary[`${kind}:${status}`] ?? 0) + 1;
    lines.push([kind, id, name, status, uploaded, licensed, preferred, brokenCount, notes].map(cell).join(","));
  };

  for (const d of drivers.rows) {
    const uploads = portraitsByDriver.get(d.id) ?? [];
    const lic = mediaByKey.get(`driver:${d.id}:portrait`) ?? [];
    const brokenCount = uploads.filter((u) => broken.has(`${d.id}|${u.season_key}`)).length;
    const status = uploads.length && lic.length ? "both" : uploads.length ? "uploaded-only" : lic.length ? "licensed-only" : "missing";
    add("driver", d.id, d.name, status, uploads.length, lic.length, lic.filter((m) => m.is_preferred).length, brokenCount,
      uploads.length ? "uploaded portraits: unverified licence" : "");
  }
  for (const c of constructors.rows) {
    const lic = [...(mediaByKey.get(`constructor:${c.id}:logo`) ?? []), ...(mediaByKey.get(`constructor:${c.id}:photo`) ?? [])];
    const local = logos.has(c.id);
    const status = local && lic.length ? "both" : local ? "local-only" : lic.length ? "licensed-only" : "missing";
    add("constructor", c.id, c.name, status, local ? 1 : 0, lic.length, lic.filter((m) => m.is_preferred).length, 0,
      local ? "local logo: trademark, unverified licence" : "");
  }
  for (const c of circuits.rows) {
    const lic = [...(mediaByKey.get(`circuit:${c.id}:photo`) ?? []), ...(mediaByKey.get(`circuit:${c.id}:track`) ?? [])];
    add("circuit", c.id, c.name, lic.length ? "licensed-only" : "missing", 0, lic.length, lic.filter((m) => m.is_preferred).length, 0, "");
  }

  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, `${lines.join("\n")}\n`);
  console.log(summary);
  console.log(`Broken uploaded portrait URLs: ${broken.size}${!base ? " (not checked: no image base URL)" : ""}`);
  console.log(`Report: ${out}`);
} finally {
  await pool.end();
}
