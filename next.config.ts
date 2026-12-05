import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

function driverImageRemotePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
  const raw = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim();
  if (!raw) return [];

  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return [];
    const pathname = url.pathname.replace(/\/+$/, "");
    return [
      {
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        port: url.port,
        pathname: `${pathname}/**`,
        search: "",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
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
      ...(driverImageRemotePatterns() ?? []),
      // Openly licensed images from Wikimedia Commons (see scripts/media/commons-fetch.mjs).
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
      { protocol: "https", hostname: "thumb.wikimedia.org", pathname: "/wikipedia/commons/**" },
    ],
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
