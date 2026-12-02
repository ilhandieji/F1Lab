import { FIRST_SEASON, LAST_SEASON } from "@/lib/grid/seasons";

const MAX_ROUND = 40;

export function raceHref(year: number, round: number, tab?: string) {
  const base = `/race/${year}/${round}`;
  return tab ? `${base}?tab=${tab}` : base;
}

export function parseRaceParams(yearRaw: string, roundRaw: string): { year: number; round: number } | null {
  if (!/^\d{4}$/.test(yearRaw) || !/^\d{1,2}$/.test(roundRaw)) return null;
  const year = Number(yearRaw);
  const round = Number(roundRaw);
  if (year < FIRST_SEASON || year > LAST_SEASON || round < 1 || round > MAX_ROUND) return null;
  return { year, round };
}
