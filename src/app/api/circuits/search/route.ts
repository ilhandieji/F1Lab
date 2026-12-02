import { NextResponse } from "next/server";
import { searchCircuits } from "@/lib/circuit/circuit-search";
import { clampSearchQuery } from "@/lib/search/name-query";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const circuits = await searchCircuits(clampSearchQuery(searchParams.get("q")));
  return NextResponse.json({ circuits }, { headers: { "cache-control": "public, max-age=300" } });
}
