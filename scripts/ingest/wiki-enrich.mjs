/**
 * Link F1DB drivers, constructors and circuits to Wikipedia (en + fa) and Wikidata, and store a short
 * lead-section summary in each language (Wikipedia text is CC BY-SA 4.0; the site shows attribution).
 *
 * Matching: F1DB rows are matched to Jolpica's dump (which carries English Wikipedia links) by
 * name + date of birth (drivers), name (constructors) or coordinates (circuits).
 * data/overrides/wiki.json can set or clear a title: { "driver:max-verstappen": "Max Verstappen", "constructor:x": null }.
 *
 * Usage:
 *   node scripts/ingest/wiki-enrich.mjs --dry-run
 *   node scripts/ingest/wiki-enrich.mjs [--kinds=driver,constructor,circuit] [--zip=jolpica.zip]
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../lib/args.mjs";
import { createPool, createSyncState } from "../lib/db.mjs";
import { createHttpClient } from "../lib/http.mjs";
import { nameKey, openJolpicaDump } from "../lib/jolpica-dump.mjs";
import { chunk, enwikiTitleFromUrl, trimSummary } from "./wiki-lib.mjs";
import { haversineKm } from "./circuit-geometry.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = parseArgs();
const kinds = new Set((typeof args.kinds === "string" ? args.kinds : "driver,constructor,circuit").split(","));
const http = createHttpClient({ minIntervalMs: 150, maxRetries: 6 });

async function loadOverrides() {
  try {
    return JSON.parse(await readFile(path.join(repoRoot, "data/overrides/wiki.json"), "utf8"));
  } catch {
    return {};
  }
}

async function matchDrivers(pool, dump) {
  const { rows } = await pool.query(
    "SELECT id, first_name, last_name, name, to_char(date_of_birth, 'YYYY-MM-DD') AS dob FROM public.driver",
  );
  const byNameDob = new Map();
  const byDob = new Map();
  for await (const d of dump.rows("driver")) {
    const title = enwikiTitleFromUrl(d.wikipedia);
    if (!title) continue;
    byNameDob.set(`${nameKey(d.forename + d.surname)}|${d.date_of_birth}`, title);
    const list = byDob.get(d.date_of_birth) ?? [];
    list.push({ surname: nameKey(d.surname), title });
    byDob.set(d.date_of_birth, list);
  }
  return rows.map((r) => {
    const exact = byNameDob.get(`${nameKey(r.first_name + r.last_name)}|${r.dob}`);
    const sameDay = byDob.get(r.dob) ?? [];
    const bySurname = sameDay.find((c) => c.surname === nameKey(r.last_name))?.title;
    return { id: r.id, title: exact ?? bySurname ?? (sameDay.length === 1 ? sameDay[0].title : null) };
  });
}

async function matchConstructors(pool, dump) {
  const { rows } = await pool.query("SELECT id, name, full_name FROM public.constructor");
  const byName = new Map();
  for await (const t of dump.rows("team")) {
    const title = enwikiTitleFromUrl(t.wikipedia);
    if (title && !byName.has(nameKey(t.name))) byName.set(nameKey(t.name), title);
  }
  return rows.map((r) => ({ id: r.id, title: byName.get(nameKey(r.name)) ?? byName.get(nameKey(r.full_name)) ?? null }));
}

async function matchCircuits(pool, dump) {
  const { rows } = await pool.query("SELECT id, latitude::float8 AS lat, longitude::float8 AS lon FROM public.circuit");
  const candidates = [];
  for await (const c of dump.rows("circuit")) {
    const title = enwikiTitleFromUrl(c.wikipedia);
    if (title) candidates.push({ lat: Number(c.latitude), lon: Number(c.longitude), title });
  }
  return rows.map((r) => {
    const best = candidates.map((c) => ({ c, km: haversineKm(r, c) })).sort((a, b) => a.km - b.km)[0];
    return { id: r.id, title: best && best.km <= 5 ? best.c.title : null };
  });
}

/** enwiki titles -> { qid, fa title, resolved en title } via pageprops + langlinks (50 per call). */
async function resolveTitles(titles) {
  const out = new Map();
  for (const batch of chunk([...new Set(titles)], 50)) {
    const params = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", redirects: "1",
      prop: "pageprops|langlinks", ppprop: "wikibase_item", lllang: "fa", lllimit: "max", titles: batch.join("|"),
    });
    const data = await http.json(`https://en.wikipedia.org/w/api.php?${params}`);
    const alias = new Map();
    for (const n of data.query?.normalized ?? []) alias.set(n.to, n.from);
    for (const r of data.query?.redirects ?? []) alias.set(r.to, alias.get(r.from) ?? r.from);
    for (const page of data.query?.pages ?? []) {
      if (page.missing) continue;
      const original = alias.get(page.title) ?? page.title;
      const info = { enTitle: page.title, qid: page.pageprops?.wikibase_item ?? null, faTitle: page.langlinks?.[0]?.title ?? null };
      out.set(original, info);
      out.set(page.title, info);
    }
  }
  return out;
}

/** Lead-section plain-text extracts (20 per call, the API limit for exintro). */
async function extracts(host, titles) {
  const out = new Map();
  for (const batch of chunk([...new Set(titles.filter(Boolean))], 20)) {
    const params = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", prop: "extracts", exintro: "1", explaintext: "1",
      exlimit: "max", titles: batch.join("|"),
    });
    const data = await http.json(`https://${host}/w/api.php?${params}`);
    for (const page of data.query?.pages ?? []) if (page.extract) out.set(page.title, trimSummary(page.extract));
  }
  return out;
}

async function main() {
  const pool = createPool();
  const sync = createSyncState(pool, "wiki");
  const dump = await openJolpicaDump(typeof args.zip === "string" ? args.zip : null);
  const overrides = await loadOverrides();
  try {
    const matchers = { driver: matchDrivers, constructor: matchConstructors, circuit: matchCircuits };
    for (const kind of Object.keys(matchers)) {
      if (!kinds.has(kind)) continue;
      const matches = (await matchers[kind](pool, dump)).map((m) => {
        const key = `${kind}:${m.id}`;
        return Object.hasOwn(overrides, key) ? { id: m.id, title: overrides[key] } : m;
      });
      const titled = matches.filter((m) => m.title);
      const resolved = await resolveTitles(titled.map((m) => m.title));
      const en = await extracts("en.wikipedia.org", [...resolved.values()].map((r) => r.enTitle));
      const fa = await extracts("fa.wikipedia.org", [...resolved.values()].map((r) => r.faTitle));

      let written = 0;
      for (const m of titled) {
        const info = resolved.get(m.title);
        if (!info) continue;
        written += 1;
        if (args.dryRun) continue;
        await pool.query(
          `INSERT INTO f1lab.entity_wiki (entity_kind, entity_id, wikidata_qid, enwiki_title, fawiki_title, summary_en, summary_fa, fetched_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7, now())
           ON CONFLICT (entity_kind, entity_id) DO UPDATE SET wikidata_qid = EXCLUDED.wikidata_qid,
             enwiki_title = EXCLUDED.enwiki_title, fawiki_title = EXCLUDED.fawiki_title,
             summary_en = EXCLUDED.summary_en, summary_fa = EXCLUDED.summary_fa, fetched_at = now()`,
          [kind, m.id, info.qid, info.enTitle, info.faTitle, en.get(info.enTitle) ?? null, info.faTitle ? (fa.get(info.faTitle) ?? null) : null],
        );
      }
      const withFa = titled.filter((m) => resolved.get(m.title)?.faTitle).length;
      console.log(`${args.dryRun ? "[dry-run] " : ""}${kind}: ${matches.length} rows, ${titled.length} matched, ${written} resolved, ${withFa} with Persian article`);
      const missing = matches.filter((m) => !m.title).map((m) => m.id);
      if (missing.length) console.log(`  unmatched (${missing.length}): ${missing.slice(0, 25).join(", ")}${missing.length > 25 ? ", ..." : ""}`);
      if (!args.dryRun) await sync.done(kind, written);
    }
  } finally {
    await dump.cleanup();
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
