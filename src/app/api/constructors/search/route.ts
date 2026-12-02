import { NextResponse } from "next/server";
import { clampSearchQuery } from "@/lib/search/name-query";
import { searchConstructors } from "@/lib/constructor/constructor-search";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = clampSearchQuery(searchParams.get("q"));
  const constructors = await searchConstructors(q);
  return NextResponse.json({ constructors }, { headers: { "cache-control": "public, max-age=300" } });
}
