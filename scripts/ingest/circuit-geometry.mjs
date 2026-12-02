/**
 * Track outlines from bacinger/f1-circuits (MIT licence) into f1lab.circuit_geometry.
 * Each outline is matched to the nearest F1DB circuit (centroid within MAX_DISTANCE_KM);
 * data/overrides/circuit-geometry.json can force or block a match: { "<bacinger id>": "<f1db circuit id>" | null }.
 *
 * Usage:
 *   node scripts/ingest/circuit-geometry.mjs --dry-run
 *   node scripts/ingest/circuit-geometry.mjs
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../lib/args.mjs";
import { createPool, createSyncState } from "../lib/db.mjs";
import { createHttpClient } from "../lib/http.mjs";

const SOURCE_URL = "https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson";
const MAX_DISTANCE_KM = 4;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = parseArgs();

export function haversineKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function centroid(coordinates) {
  const sum = coordinates.reduce((acc, [lon, lat]) => ({ lat: acc.lat + lat, lon: acc.lon + lon }), { lat: 0, lon: 0 });
  return { lat: sum.lat / coordinates.length, lon: sum.lon / coordinates.length };
}

async function loadOverrides() {
  try {
    return JSON.parse(await readFile(path.join(repoRoot, "data/overrides/circuit-geometry.json"), "utf8"));
  } catch {
    return {};
  }
}

async function main() {
  const http = createHttpClient({ minIntervalMs: 0 });
  const collection = await http.json(SOURCE_URL);
  const overrides = await loadOverrides();
  const pool = createPool();
  const sync = createSyncState(pool, "circuit-geometry");
  try {
    const { rows } = await pool.query("SELECT id, name, latitude::float8 AS lat, longitude::float8 AS lon FROM public.circuit");
    let matched = 0;
    for (const feature of collection.features) {
      const props = feature.properties;
      const coords = feature.geometry?.type === "LineString" ? feature.geometry.coordinates : null;
      if (!coords?.length) continue;
      let circuitId;
      if (Object.hasOwn(overrides, props.id)) {
        circuitId = overrides[props.id];
      } else {
        const center = centroid(coords);
        const best = rows
          .map((row) => ({ row, km: haversineKm(center, row) }))
          .sort((a, b) => a.km - b.km)[0];
        circuitId = best && best.km <= MAX_DISTANCE_KM ? best.row.id : null;
        if (!circuitId) console.warn(`No circuit within ${MAX_DISTANCE_KM} km for ${props.id} ${props.Name}`);
      }
      if (!circuitId) continue;
      matched += 1;
      console.log(`${args.dryRun ? "[dry-run] " : ""}${props.id} ${props.Name} -> ${circuitId}`);
      if (args.dryRun) continue;
      await pool.query(
        `INSERT INTO f1lab.circuit_geometry (circuit_id, source, source_id, geojson, length_m)
         VALUES ($1, 'bacinger/f1-circuits', $2, $3, $4)
         ON CONFLICT (circuit_id) DO UPDATE SET source_id = EXCLUDED.source_id, geojson = EXCLUDED.geojson, length_m = EXCLUDED.length_m`,
        [circuitId, props.id, JSON.stringify(feature.geometry), Number.isFinite(props.length) ? props.length : null],
      );
    }
    if (!args.dryRun) await sync.done("all", matched);
    console.log(`Matched ${matched}/${collection.features.length} outlines.`);
  } finally {
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
