"use client";

import { useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import {
  adjacentCareerYears,
  careerHref,
  parseCareerTab,
  parseSeasonParam,
  resolveCareerSeason,
  type CareerEntity,
} from "@/lib/routes/career";

type YearNavigationInput = {
  year: number;
  previous: number | null;
  next: number | null;
  hrefFor: (year: number) => string;
};

/**
 * Moving between years of a page without scrolling, with the neighbouring years prefetched.
 * Used by career pages (drivers, constructors) and season pages.
 */
export function useYearNavigation({ year, previous, next, hrefFor }: YearNavigationInput) {
  const router = useRouter();

  const navigate = useCallback(
    (target: number) => {
      if (target !== year) router.push(hrefFor(target), { scroll: false });
    },
    [hrefFor, router, year],
  );

  useEffect(() => {
    for (const neighbour of [previous, next]) {
      if (neighbour) router.prefetch(hrefFor(neighbour));
    }
  }, [hrefFor, next, previous, router]);

  return { previous, next, hrefFor, navigate };
}

/** Year navigation through a driver's or constructor's career, keeping the open tab. */
export function useCareerNavigation(entity: CareerEntity, id: string, careerYears: readonly number[], season: number) {
  const tab = useSearchParams().get("tab") ?? undefined;
  const { previous, next } = adjacentCareerYears(careerYears, season);
  const hrefFor = useCallback((target: number) => careerHref(entity, id, target, tab), [entity, id, tab]);
  return useYearNavigation({ year: season, previous, next, hrefFor });
}

/** Season and tab of a career page, read from the URL. */
export function useCareerSearchState(profile: { careerYears: readonly number[]; defaultSeason: number }) {
  const searchParams = useSearchParams();
  return {
    season: resolveCareerSeason(profile, parseSeasonParam(searchParams.get("season"))),
    activeTab: parseCareerTab(searchParams.get("tab")),
  };
}
