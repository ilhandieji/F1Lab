"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useYearNavigation } from "@/components/career/use-year-navigation";
import { adjacentSeasons, seasonHref } from "@/lib/grid/seasons";

/** Year navigation between seasons, keeping the current query (tab, filters). */
export function useSeasonNavigation(year: number) {
  const query = useSearchParams().toString();
  const hrefFor = useCallback((target: number) => seasonHref(target, query), [query]);
  return useYearNavigation({ year, ...adjacentSeasons(year), hrefFor });
}
