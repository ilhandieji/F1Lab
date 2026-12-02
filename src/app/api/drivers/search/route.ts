import { NextResponse } from "next/server";
import { clampSearchQuery } from "@/lib/search/name-query";
import { searchDrivers } from "@/lib/driver/driver-search";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = clampSearchQuery(searchParams.get("q"));
  const drivers = await searchDrivers(q);
  return NextResponse.json({ drivers }, { headers: { "cache-control": "public, max-age=300" } });
}
