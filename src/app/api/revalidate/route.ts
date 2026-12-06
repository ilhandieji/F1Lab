import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { isKnownCacheTag } from "@/lib/cache/tags";
import { env } from "@/server/config/env";

const MAX_TAGS = 50;

function secretMatches(provided: string | null): boolean {
  const expected = env.REVALIDATE_SECRET;
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST /api/revalidate with `Authorization: Bearer <REVALIDATE_SECRET>` and
 * body `{ "tags": ["f1db", "driver:max-verstappen"] }`. Used by sync scripts.
 */
export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null;
  if (!secretMatches(token)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const tags =
    body && typeof body === "object" && "tags" in body && Array.isArray(body.tags)
      ? body.tags.filter((tag): tag is string => typeof tag === "string")
      : [];
  if (tags.length === 0 || tags.length > MAX_TAGS) {
    return Response.json({ ok: false, error: "tags must be 1-50 strings" }, { status: 400 });
  }

  const unknown = tags.filter((tag) => !isKnownCacheTag(tag));
  if (unknown.length > 0) {
    return Response.json({ ok: false, error: "unknown tags", tags: unknown }, { status: 400 });
  }

  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ ok: true, revalidated: tags });
}
