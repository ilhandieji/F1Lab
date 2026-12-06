import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const isDev = process.env.NODE_ENV !== "production";

const WIKIMEDIA_ORIGINS = ["https://upload.wikimedia.org", "https://thumb.wikimedia.org"];
const OPENF1_ORIGIN = "https://api.openf1.org";
/** DuckDB-WASM downloads its signed parquet extension from here on first use. */
const DUCKDB_EXTENSIONS_ORIGIN = "https://extensions.duckdb.org";

/** Parses an optional public base URL from the environment; null when unset or not http(s). */
function publicBaseUrl(name: string): URL | null {
  const raw = process.env[name]?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

const imageBaseUrl = publicBaseUrl("NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL");
const dataBaseUrl = publicBaseUrl("NEXT_PUBLIC_DATA_BASE_URL");

function driverImageRemotePatterns(): NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> {
  if (!imageBaseUrl) return [];
  return [
    {
      protocol: imageBaseUrl.protocol === "http:" ? "http" : "https",
      hostname: imageBaseUrl.hostname,
      port: imageBaseUrl.port,
      pathname: `${imageBaseUrl.pathname.replace(/\/+$/, "")}/**`,
      search: "",
    },
  ];
}

/**
 * Content-Security-Policy without nonces: nonces would make every page dynamic and defeat the
 * cached static shells. Inline scripts (JSON-LD, the motion boot script, Next's flight data) still
 * need 'unsafe-inline'; the main protection here is the connect-src / img-src allowlist and framing.
 */
function contentSecurityPolicy(): string {
  const optionalOrigins = (...urls: Array<URL | null>) => urls.flatMap((url) => (url ? [url.origin] : []));
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "worker-src": ["'self'", "blob:"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...WIKIMEDIA_ORIGINS, ...optionalOrigins(imageBaseUrl)],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", OPENF1_ORIGIN, DUCKDB_EXTENSIONS_ORIGIN, ...optionalOrigins(dataBaseUrl), ...(isDev ? ["ws:"] : [])],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Object storage can be slow from some networks; give the image optimiser time before it gives up.
    imgOptTimeoutInSeconds: 30,
  },
  images: {
    // Portrait and logo files rarely change; keep optimised copies for a week.
    minimumCacheTTL: 604800,
    remotePatterns: [
      ...driverImageRemotePatterns(),
      // Openly licensed images from Wikimedia Commons (see scripts/media/commons-fetch.mjs).
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
      { protocol: "https", hostname: "thumb.wikimedia.org", pathname: "/wikipedia/commons/**" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
