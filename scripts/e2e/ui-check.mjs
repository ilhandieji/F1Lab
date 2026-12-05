/**
 * End-to-end UI checks against a running site, in headless Chrome (playwright-core, no bundled browser).
 *
 * Usage:
 *   node scripts/e2e/ui-check.mjs [--base=http://localhost:3000] [--chrome=/usr/bin/google-chrome] [--shots=dir]
 *
 * Checks: every route type in en and fa loads without errors, no horizontal overflow on phones,
 * the lightbox opens and closes (Escape, backdrop, picture) and releases the scroll lock,
 * navigation lands at the top of the new page, driver backdrops show the driver's own team,
 * avatars request small optimised images, and content is visible with reduced motion.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }),
);
const BASE = (args.base ?? "http://localhost:3000").replace(/\/$/, "");
const CHROME = args.chrome ?? "/usr/bin/google-chrome";
const SHOTS = typeof args.shots === "string" ? path.resolve(args.shots) : null;

const ROUTES = [
  "/", "/grid/2021", "/grid/2021?tab=constructors", "/grid/2021?tab=activity", "/grid/2021?tab=calendar",
  "/grid/2021?tab=progression", "/grid/1955", "/driver/max-verstappen", "/driver/max-verstappen?tab=races",
  "/driver/juan-manuel-fangio", "/constructor/ferrari", "/constructor/ferrari?tab=races", "/race/2021/22",
  "/race/2021/22?tab=laps", "/race/2024/21?tab=strategy", "/race/1950/1", "/circuit", "/circuit/monza",
  "/records", "/engine/honda", "/tyre/pirelli", "/playground", "/points", "/credits", "/this-page-does-not-exist",
];

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

async function settle(page, ms = 600) {
  await page.waitForLoadState("networkidle", { timeout: 45_000 }).catch(() => {});
  await page.waitForTimeout(ms);
}

/** Runs one check group; a crash fails that group instead of aborting the whole run. */
async function guard(name, fn) {
  try {
    await fn();
  } catch (error) {
    check(name, false, error instanceof Error ? error.message.split("\n")[0] : String(error));
  }
}

async function routeSmoke(browser) {
  for (const locale of ["", "/fa"]) {
    for (const route of ROUTES) {
      await guard(`load ${locale || "/en"}${route}`, () => smokeOne(browser, locale, route));
    }
  }
}

async function smokeOne(browser, locale, route) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && !/Failed to load resource|404|net::ERR/.test(m.text())) errors.push(m.text().slice(0, 160));
    });
    const url = `${BASE}${locale}${route === "/" && locale ? "" : route}`;
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await settle(page, 1500); // past the page-entry fade, so screenshots show the content
    const status = response?.status() ?? 0;
    const expected = route === "/this-page-does-not-exist" ? 404 : 200;
    const appError = await page.locator("text=Application error").count();
    check(`load ${locale || "/en"}${route}`, status === expected && appError === 0 && errors.length === 0, errors[0] ?? `status ${status}`);
    if (SHOTS && route !== "/this-page-does-not-exist") {
      const file = `${(locale || "en").replace("/", "")}${route.replace(/[/?=&]+/g, "_")}.png`;
      await page.screenshot({ path: path.join(SHOTS, file) });
    }
  } finally {
    await page.close().catch(() => {});
  }
}

async function mobileOverflow(browser) {
  for (const route of ["/", "/fa", "/grid/2021", "/fa/grid/2021", "/driver/lewis-hamilton", "/fa/driver/lewis-hamilton", "/race/2021/22", "/records", "/playground"]) {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await settle(page, 1500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`mobile no horizontal overflow ${route}`, overflow <= 1, `${overflow}px`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `mobile${route.replace(/[/?=&]+/g, "_") || "_home"}.png`) });
    await page.close();
  }
}

async function lightbox(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/grid/2021`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await settle(page, 1500);
  const trigger = page.locator('button[aria-label^="View original"]:visible').first();
  const dialog = page.locator("dialog.lightbox[open]");
  const overflow = () => page.evaluate(() => document.documentElement.style.overflow || "");

  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await dialog.waitFor({ timeout: 5000 });
  check("lightbox opens and locks scroll", (await overflow()) === "hidden");
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "lightbox.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check("lightbox closes on Escape", (await dialog.count()) === 0 && (await overflow()) === "");

  await trigger.click();
  await dialog.waitFor({ timeout: 5000 });
  await page.mouse.click(12, 450);
  await page.waitForTimeout(300);
  check("lightbox closes on click outside", (await dialog.count()) === 0 && (await overflow()) === "");

  await trigger.click();
  await dialog.waitFor({ timeout: 5000 });
  await page.locator("dialog.lightbox[open] figure").click();
  await page.waitForTimeout(300);
  check("lightbox closes on click on picture", (await dialog.count()) === 0 && (await overflow()) === "");
  await page.close();
}

async function navigationScroll(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/grid/2021`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await settle(page, 1200);
  await page.evaluate(() => window.scrollTo(0, 1400));
  await page.waitForTimeout(500);
  const link = page.locator('a[href*="/driver/"]:visible').nth(4);
  await link.click();
  await page.waitForURL(/\/driver\//, { timeout: 30_000 });
  await settle(page, 1500);
  const y = await page.evaluate(() => window.scrollY);
  check("navigation lands at the top of the new page", y < 5, `scrollY ${y}`);
  await page.close();
}

async function backdrops(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/driver/max-verstappen?season=2023`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await settle(page);
  const alt = await page.locator("figure img").first().getAttribute("alt").catch(() => null);
  const slate = await page.locator(".t-slate").first().textContent().catch(() => "");
  check("Verstappen 2023 backdrop is a Red Bull car (or a title card)", !/Mercedes|Hamilton/i.test(`${alt} ${slate}`), `${alt ?? "title card"} | ${slate}`);
  await page.close();
}

async function avatarSizes(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const requests = [];
  page.on("request", (r) => {
    if (r.resourceType() === "image") requests.push(r.url());
  });
  await page.goto(`${BASE}/grid/2021`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await settle(page, 1500);
  // Row avatars come either through the optimiser (?w=) or as sized Commons thumbnails (/120px-).
  const widthOf = (u) => {
    if (/_next\/image/.test(u)) return /portrait|headshot|wikimedia/i.test(decodeURIComponent(u)) ? Number(new URL(u).searchParams.get("w")) : null;
    const thumb = /upload\.wikimedia\.org\/.*\/(\d+)px-/.exec(u);
    return thumb ? Number(thumb[1]) : null;
  };
  const widths = requests.map(widthOf).filter((w) => w !== null);
  const small = widths.filter((w) => w <= 128).length;
  check("row avatars request small images", small >= 10, `${small} of ${widths.length} at ≤128px`);
  await page.close();
}

async function reducedMotion(browser) {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/records`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await settle(page, 300);
  const hidden = await page.evaluate(
    () => [...document.querySelectorAll("[data-reveal]")].filter((el) => Number(getComputedStyle(el).opacity) < 1).length,
  );
  check("reduced motion shows all content immediately", hidden === 0, `${hidden} hidden`);
  await context.close();
}

async function keyboardFocus(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await settle(page);
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? getComputedStyle(el).outlineStyle : "none";
  });
  check("first Tab stop shows a focus ring", outline !== "none", outline);
  await page.close();
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  if (SHOTS) await mkdir(SHOTS, { recursive: true });
  await routeSmoke(browser);
  await guard("mobile overflow", () => mobileOverflow(browser));
  await guard("lightbox", () => lightbox(browser));
  await guard("navigation scroll", () => navigationScroll(browser));
  await guard("backdrops", () => backdrops(browser));
  await guard("avatar sizes", () => avatarSizes(browser));
  await guard("reduced motion", () => reducedMotion(browser));
  await guard("keyboard focus", () => keyboardFocus(browser));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) process.exitCode = 1;
