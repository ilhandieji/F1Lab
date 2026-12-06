/**
 * Collect openly licensed images from Wikimedia Commons for drivers, constructors and circuits.
 *
 * For every entity with a Wikidata id (f1lab.entity_wiki, from scripts/ingest/wiki-enrich.mjs) it reads
 * Wikidata image properties, keeps only files whose Commons licence allows reuse with attribution
 * (CC0, public domain, CC BY, CC BY-SA), and records them in f1lab.media_asset with author and licence.
 * Existing driver_portrait rows and logos in public/assets are never changed.
 *
 * A Commons image is marked preferred when the entity has no existing image of that kind, or when
 * --prefer-licensed is passed. data/overrides/media.json pins a file: { "driver:x:portrait": "File:Name.jpg" }.
 *
 * Usage:
 *   node scripts/media/commons-fetch.mjs --dry-run
 *   node scripts/media/commons-fetch.mjs [--kinds=driver,constructor,circuit] [--prefer-licensed]
 *   node scripts/media/commons-fetch.mjs --upload     # also mirror WebP variants (320/960 px) to object storage
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../lib/args.mjs";
import { createPool, createSyncState } from "../lib/db.mjs";
import { createHttpClient } from "../lib/http.mjs";
import { chunk } from "../ingest/wiki-lib.mjs";
import { assertCommonsUploadUrl, claimFiles, creditText, isAcceptedLicense, qualityScore, stripHtml } from "./commons-lib.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = parseArgs();
const kinds = new Set((typeof args.kinds === "string" ? args.kinds : "driver,constructor,circuit").split(","));
const http = createHttpClient({ minIntervalMs: 200, maxRetries: 6 });
const THUMB_WIDTH = 960;
const VARIANT_WIDTHS = [320, 960];

/** Wikidata properties to read per entity kind, and the media role each one fills. */
const PROPERTIES = {
  driver: [["P18", "portrait"]],
  constructor: [["P154", "logo"], ["P18", "photo"]],
  circuit: [["P18", "photo"], ["P15", "track"]],
};

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(path.join(repoRoot, file), "utf8"));
  } catch {
    return fallback;
  }
}

async function localLogoIds() {
  const source = await readFile(path.join(repoRoot, "src/lib/team-logos.ts"), "utf8");
  const block = source.slice(source.indexOf("defineTeamLogoPaths({"), source.indexOf("});", source.indexOf("defineTeamLogoPaths({")));
  return new Set([...block.matchAll(/^\s{2}"?([a-z0-9-]+)"?\s*:/gm)].map((m) => m[1]));
}

async function wikidataEntities(qids) {
  const out = new Map();
  for (const batch of chunk(qids, 50)) {
    const params = new URLSearchParams({ action: "wbgetentities", format: "json", props: "claims", ids: batch.join("|") });
    const data = await http.json(`https://www.wikidata.org/w/api.php?${params}`);
    for (const [id, entity] of Object.entries(data.entities ?? {})) out.set(id, entity);
  }
  return out;
}

async function commonsInfo(fileTitles) {
  const out = new Map();
  for (const batch of chunk([...new Set(fileTitles)], 50)) {
    const params = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata", iiurlwidth: String(THUMB_WIDTH), titles: batch.join("|"),
    });
    const data = await http.json(`https://commons.wikimedia.org/w/api.php?${params}`);
    const alias = new Map((data.query?.normalized ?? []).map((n) => [n.to, n.from]));
    for (const page of data.query?.pages ?? []) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      out.set(alias.get(page.title) ?? page.title, { title: page.title, ...info });
    }
  }
  return out;
}

async function mirrorToStorage(storage, sharp, asset) {
  const original = await http.buffer(assertCommonsUploadUrl(asset.remote_url));
  const hash = createHash("sha1").update(original).digest("hex").slice(0, 16);
  const base = `media/${asset.entity_kind}/${asset.entity_id}/${asset.season_key}/${hash}`;
  for (const width of VARIANT_WIDTHS) {
    const webp = await sharp(original, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    await storage.put({ key: `${base}-${width}.webp`, body: webp, contentType: "image/webp", cacheControl: "public, max-age=31536000, immutable" });
  }
  return `${base}-960.webp`;
}

async function main() {
  const pool = createPool();
  const sync = createSyncState(pool, "commons");
  const overrides = await readJson("data/overrides/media.json", {});
  const logos = await localLogoIds();
  const legacyPortraits = new Set(
    (await pool.query("SELECT DISTINCT driver_id FROM public.driver_portrait")).rows.map((r) => r.driver_id),
  );
  let storage = null;
  let sharp = null;
  if (args.upload && !args.dryRun) {
    storage = (await import("../lib/storage.mjs")).createArvanStorage();
    sharp = (await import("sharp")).default;
  }

  try {
    const { rows: wikis } = await pool.query(
      "SELECT entity_kind, entity_id, wikidata_qid FROM f1lab.entity_wiki WHERE wikidata_qid IS NOT NULL",
    );
    for (const kind of Object.keys(PROPERTIES)) {
      if (!kinds.has(kind)) continue;
      const entities = wikis.filter((w) => w.entity_kind === kind);
      const wd = await wikidataEntities(entities.map((e) => e.wikidata_qid));
      const candidates = [];
      for (const entity of entities) {
        for (const [property, role] of PROPERTIES[kind]) {
          for (const claim of claimFiles(wd.get(entity.wikidata_qid), property)) {
            candidates.push({ ...claim, kind, id: entity.entity_id, role });
          }
        }
      }
      const pinned = Object.entries(overrides)
        .filter(([key]) => key.startsWith(`${kind}:`))
        .map(([key, file]) => {
          const [, id, role] = key.split(":");
          return { file, year: null, preferred: true, kind, id, role, pinned: true };
        });
      const all = [...candidates, ...pinned];
      const info = await commonsInfo(all.map((c) => c.file));

      const accepted = [];
      let rejected = 0;
      for (const c of all) {
        const meta = info.get(c.file);
        const ext = meta?.extmetadata ?? {};
        const license = stripHtml(ext.LicenseShortName?.value);
        if (!meta || !isAcceptedLicense(license)) {
          rejected += 1;
          continue;
        }
        const author = stripHtml(ext.Artist?.value) || null;
        accepted.push({
          entity_kind: kind,
          entity_id: c.id,
          season_key: c.year ?? "default",
          role: c.role,
          file_title: meta.title,
          source_page_url: meta.descriptionurl,
          remote_url: meta.thumburl ?? meta.url,
          width: meta.thumbwidth ?? meta.width,
          height: meta.thumbheight ?? meta.height,
          mime: meta.mime,
          license_code: license,
          license_url: ext.LicenseUrl?.value ?? null,
          author,
          credit_text: creditText({ author, license, fileTitle: meta.title }),
          quality_score: (c.pinned ? 100 : 0) + qualityScore({ width: meta.width, height: meta.height, role: c.role, preferredRank: c.preferred }),
        });
      }

      // One preferred image per entity / role / season: pinned, else best score where nothing exists yet.
      const groups = Map.groupBy(accepted, (a) => `${a.entity_id}|${a.role}|${a.season_key}`);
      for (const group of groups.values()) {
        group.sort((a, b) => b.quality_score - a.quality_score);
        const best = group[0];
        const hasExisting =
          (best.role === "portrait" && legacyPortraits.has(best.entity_id)) || (best.role === "logo" && logos.has(best.entity_id));
        best.is_preferred = best.quality_score >= 100 || Boolean(args.preferLicensed) || !hasExisting;
      }

      console.log(`${args.dryRun ? "[dry-run] " : ""}${kind}: ${all.length} files on Wikidata, ${accepted.length} openly licensed, ${rejected} rejected, ${accepted.filter((a) => a.is_preferred).length} preferred`);
      if (args.dryRun) {
        for (const a of accepted.slice(0, 5)) console.log(`  ${a.entity_id} ${a.role} ${a.license_code} ${a.file_title}`);
        continue;
      }

      for (const a of accepted) {
        let objectKey = null;
        if (storage) {
          try {
            objectKey = await mirrorToStorage(storage, sharp, a);
          } catch (error) {
            console.warn(`  mirror failed for ${a.file_title}: ${error.message}`);
          }
        }
        await pool.query(
          `INSERT INTO f1lab.media_asset (entity_kind, entity_id, season_key, role, source, file_title, source_page_url,
             remote_url, object_key, width, height, mime, license_code, license_url, author, credit_text, is_preferred, quality_score, fetched_at)
           VALUES ($1,$2,$3,$4,'commons',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17, now())
           ON CONFLICT (entity_kind, entity_id, role, file_title) DO UPDATE SET season_key = EXCLUDED.season_key,
             source_page_url = EXCLUDED.source_page_url, remote_url = EXCLUDED.remote_url,
             object_key = COALESCE(EXCLUDED.object_key, f1lab.media_asset.object_key),
             width = EXCLUDED.width, height = EXCLUDED.height, mime = EXCLUDED.mime, license_code = EXCLUDED.license_code,
             license_url = EXCLUDED.license_url, author = EXCLUDED.author, credit_text = EXCLUDED.credit_text,
             is_preferred = EXCLUDED.is_preferred, quality_score = EXCLUDED.quality_score, fetched_at = now()`,
          [a.entity_kind, a.entity_id, a.season_key, a.role, a.file_title, a.source_page_url, a.remote_url, objectKey,
            a.width, a.height, a.mime, a.license_code, a.license_url, a.author, a.credit_text, Boolean(a.is_preferred), a.quality_score],
        );
      }
      await sync.done(kind, accepted.length);
    }

    if (!args.dryRun) await exportLogoManifest(pool);
  } finally {
    await pool.end();
  }
}

/** Preferred licensed constructor logos as a static file, read synchronously by src/lib/team-logos.ts. */
async function exportLogoManifest(pool) {
  const { rows } = await pool.query(
    `SELECT entity_id, remote_url, object_key, credit_text, source_page_url FROM f1lab.media_asset
     WHERE entity_kind = 'constructor' AND role = 'logo' AND is_preferred ORDER BY entity_id`,
  );
  const base = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "");
  const manifest = Object.fromEntries(
    rows.map((r) => [
      r.entity_id,
      { src: r.object_key && base ? `${base}/${r.object_key}` : r.remote_url, credit: r.credit_text, page: r.source_page_url },
    ]),
  );
  const file = path.join(repoRoot, "src/lib/media/licensed-team-logos.json");
  await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Wrote ${rows.length} licensed logos to ${path.relative(repoRoot, file)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
