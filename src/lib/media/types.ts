export type LicensedImage = {
  entityKind: string;
  entityId: string;
  role: string;
  url: string;
  width: number | null;
  height: number | null;
  fileTitle: string;
  pageUrl: string;
  license: string;
  licenseUrl: string | null;
  author: string | null;
  credit: string;
};

/** A licensed photograph of a team's car, used as a page backdrop. */
export type TeamBackdrop = {
  src: string;
  credit: string;
  pageUrl: string;
  teamId: string;
  teamName: string;
};
