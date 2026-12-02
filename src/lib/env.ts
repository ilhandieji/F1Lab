import "server-only";
import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .transform((value) => value.replace(/\/+$/, ""))
  .pipe(z.url({ protocol: /^https?$/ }))
  .optional()
  .or(z.literal("").transform(() => undefined));

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().trim().min(1, "DATABASE_URL is required"),
  /** Shared secret for POST /api/revalidate. The route is disabled while this is unset. */
  REVALIDATE_SECRET: z.string().trim().min(32).optional().or(z.literal("").transform(() => undefined)),
  /** Canonical public origin, used for sitemap.xml and robots.txt. */
  SITE_URL: optionalUrl,
  NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL: optionalUrl,
  /** Public origin for Parquet, telemetry and other static data files. */
  NEXT_PUBLIC_DATA_BASE_URL: optionalUrl,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function parseServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (parsed.success) return parsed.data;
  const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  throw new Error(`Invalid environment variables:\n${issues.join("\n")}`);
}

export const env: ServerEnv = parseServerEnv();
