/**
 * Download the hand-picked, openly licensed photographs used as cinematic stills across the site
 * (landing hero, decade reel, page backdrops) from Wikimedia Commons, convert them to WebP in two widths,
 * and write src/lib/cinema/stills.generated.json with author, licence and source page for each.
 *
 * Usage: node scripts/media/fetch-cinema-stills.mjs [--force]
 */
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { parseArgs } from "../lib/args.mjs";
import { createHttpClient } from "../lib/http.mjs";
import { assertCommonsUploadUrl, creditText, isAcceptedLicense, stripHtml } from "./commons-lib.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(repoRoot, "public/cinema");
const WIDTHS = [1280, 2560];
const args = parseArgs();
const http = createHttpClient({ minIntervalMs: 300, maxRetries: 6, timeoutMs: 120_000 });

/** id -> Commons file. Order matters only for readability. */
export const STILLS = {
  "hero-sparks": "File:FIA F1 Austria 2023 Nr. 1 (3).jpg",
  "night-singapore": "File:1 singapore f1 night race 2012 city skyline.jpg",
  "era-1950": "File:START, autoraces, Bestanddeelnr 904-0841.jpg",
  "era-1960": "File:Lotus Cosworth 49 - Flickr - Supermac1961.jpg",
  "era-1970": "File:1975 Italian GP race start - Niki Lauda & Clay Regazzoni (Ferrari 312T).jpg",
  "era-1980": "File:McLaren MP4-4 at Goodwood 2014 002.jpg",
  "era-1990": "File:F1 Hockenheimring 1992 beide Williams FW14B 002.jpg",
  "era-2000": "File:Michael Schumacher - Ferrari F2004 at Woodcote at the 2004 British Grand Prix (50838100347).jpg",
  "era-2010": "File:Red Bull duo 2016 Malaysia Race.jpg",
  "era-2020": "File:Lewis Hamilton 2020 Tuscan Grand Prix - race day (cropped).jpg",
  "duel-2017": "File:Max Verstappen overtaking Lewis Hamilton 2017 Malaysia 1.jpg",
  "sparks-2025": "File:2025 Japan GP - McLaren - Lando Norris - FP1 (2).jpg",
};

async function exists(file) {
  return stat(file).then(() => true, () => false);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const titles = Object.values(STILLS);
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", prop: "imageinfo",
    iiprop: "url|size|extmetadata", iiurlwidth: String(Math.max(...WIDTHS)), titles: titles.join("|"),
  });
  const data = await http.json(`https://commons.wikimedia.org/w/api.php?${params}`);
  const alias = new Map((data.query?.normalized ?? []).map((n) => [n.from, n.to]));
  const pages = new Map((data.query?.pages ?? []).map((p) => [p.title, p]));

  const manifest = {};
  for (const [id, file] of Object.entries(STILLS)) {
    const page = pages.get(alias.get(file) ?? file);
    const info = page?.imageinfo?.[0];
    const license = stripHtml(info?.extmetadata?.LicenseShortName?.value);
    if (!info || !isAcceptedLicense(license)) {
      console.warn(`skip ${id}: ${info ? `licence ${license}` : "not found"}`);
      continue;
    }
    const author = stripHtml(info.extmetadata?.Artist?.value) || null;
    const targets = WIDTHS.map((w) => path.join(outDir, `${id}-${w}.webp`));
    if (args.force || !(await Promise.all(targets.map(exists))).every(Boolean)) {
      const original = await http.buffer(assertCommonsUploadUrl(info.thumburl ?? info.url));
      for (const [i, width] of WIDTHS.entries()) {
        await sharp(original, { limitInputPixels: 40_000_000 }).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 74 }).toFile(targets[i]);
      }
    }
    const meta = await sharp(targets.at(-1)).metadata();
    manifest[id] = {
      width: meta.width,
      height: meta.height,
      fileTitle: page.title,
      pageUrl: info.descriptionurl,
      license,
      licenseUrl: info.extmetadata?.LicenseUrl?.value ?? null,
      author,
      credit: creditText({ author, license, fileTitle: page.title }),
    };
    console.log(`${id}: ${meta.width}x${meta.height} ${license}`);
  }
  await mkdir(path.join(repoRoot, "src/lib/cinema"), { recursive: true });
  await writeFile(path.join(repoRoot, "src/lib/cinema/stills.generated.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exitCode = 1;
  });
}
