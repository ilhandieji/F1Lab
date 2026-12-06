import { pointsToNumber } from "@/lib/format/decimal";

/** Points of a race row; F1DB leaves the column empty when no points were scored. */
export function racePointsToNumber(points: unknown): number {
  if (points === null || points === undefined) return 0;
  return pointsToNumber(points);
}

const RETIREMENT_CODES = new Set(["R", "DNF", "DNS", "NC"]);

/** True when a result is a retirement, non-start or non-classification. */
export function isRetirement(positionText: string, reason: string | null): boolean {
  if (reason) return true;
  return RETIREMENT_CODES.has(positionText.toUpperCase());
}
