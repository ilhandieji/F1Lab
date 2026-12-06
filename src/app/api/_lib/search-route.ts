import { NextResponse } from "next/server";
import { clampSearchQuery } from "@/lib/search/name-query";

/** Search answers change only after a data sync; let browsers and the CDN reuse them briefly. */
const CACHE_CONTROL = "public, max-age=300";

/**
 * GET handler for `/api/<entity>/search?q=`: clamps the query, runs the search and returns
 * `{ [key]: hits }`. Unexpected errors are logged and answered with a generic 500.
 */
export function createSearchRoute<THit>(key: string, search: (query: string) => Promise<THit[]>) {
  return async function GET(request: Request) {
    const query = clampSearchQuery(new URL(request.url).searchParams.get("q"));
    try {
      const hits = await search(query);
      return NextResponse.json({ [key]: hits }, { headers: { "cache-control": CACHE_CONTROL } });
    } catch (error) {
      console.error(`search ${key} failed`, error);
      return NextResponse.json({ error: "search failed" }, { status: 500 });
    }
  };
}
