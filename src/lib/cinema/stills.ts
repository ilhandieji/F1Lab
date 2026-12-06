import manifest from "./stills.generated.json" with { type: "json" };

export type StillId = keyof typeof manifest;

export type Still = {
  id: StillId;
  src: string;
  srcSmall: string;
  width: number;
  height: number;
  credit: string;
  pageUrl: string;
  license: string;
};

const DECADE_STILLS: Record<number, StillId> = {
  1950: "era-1950",
  1960: "era-1960",
  1970: "era-1970",
  1980: "era-1980",
  1990: "era-1990",
  2000: "era-2000",
  2010: "era-2010",
  2020: "era-2020",
};

export function getStill(id: StillId): Still {
  const entry = manifest[id];
  return {
    id,
    src: `/cinema/${id}-2560.webp`,
    srcSmall: `/cinema/${id}-1280.webp`,
    width: entry.width,
    height: entry.height,
    credit: entry.credit,
    pageUrl: entry.pageUrl,
    license: entry.license,
  };
}

/** The decade still for a season, e.g. 1988 -> the 1980s still. */
export function decadeStill(year: number): Still {
  const decade = Math.min(2020, Math.max(1950, Math.floor(year / 10) * 10));
  return getStill(DECADE_STILLS[decade] ?? "era-2020");
}

export const DECADES = Object.keys(DECADE_STILLS).map(Number);

export function allStills(): Still[] {
  return (Object.keys(manifest) as StillId[]).map(getStill);
}
