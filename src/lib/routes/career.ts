/** Pages with a season-by-season career: drivers and constructors share their URL scheme. */
export type CareerEntity = "driver" | "constructor";

export const CAREER_TABS = [{ id: "season" }, { id: "races" }] as const;

export type CareerTabId = (typeof CAREER_TABS)[number]["id"];

export const DEFAULT_CAREER_TAB: CareerTabId = "season";

export function isCareerTabId(value: string | null | undefined): value is CareerTabId {
  return CAREER_TABS.some((tab) => tab.id === value);
}

/** First value of a search param that may be repeated (`?tab=a&tab=b`). */
export function firstParam(value: string | string[] | null | undefined): string | undefined {
  return (Array.isArray(value) ? value[0] : value) ?? undefined;
}

export function parseCareerTab(value: string | string[] | null | undefined): CareerTabId {
  const tab = firstParam(value);
  return isCareerTabId(tab) ? tab : DEFAULT_CAREER_TAB;
}

/** `/driver/max-verstappen?season=2021&tab=races`; the default tab is left out of the URL. */
export function careerHref(entity: CareerEntity, id: string, season?: number, tab?: string): string {
  const params = new URLSearchParams();
  if (season !== undefined) params.set("season", String(season));
  if (tab && tab !== DEFAULT_CAREER_TAB) params.set("tab", tab);
  const query = params.toString();
  return query ? `/${entity}/${id}?${query}` : `/${entity}/${id}`;
}

export function parseSeasonParam(value: string | string[] | null | undefined): number | null {
  const raw = firstParam(value);
  if (!raw || !/^\d{4}$/.test(raw)) return null;
  return Number(raw);
}

/** The requested season when the career includes it, otherwise the profile's default season. */
export function resolveCareerSeason(
  profile: { careerYears: readonly number[]; defaultSeason: number },
  seasonParam: number | null,
): number {
  return seasonParam !== null && profile.careerYears.includes(seasonParam) ? seasonParam : profile.defaultSeason;
}

export function adjacentCareerYears(careerYears: readonly number[], year: number) {
  const index = careerYears.indexOf(year);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index > 0 ? careerYears[index - 1]! : null,
    next: index < careerYears.length - 1 ? careerYears[index + 1]! : null,
  };
}
