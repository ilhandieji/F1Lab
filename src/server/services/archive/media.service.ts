import "server-only";
import { licensedMediaUrl } from "@/lib/media/media-url";
import type { LicensedImage, TeamBackdrop } from "@/lib/media/types";
import type { EntityWiki, WikiEntityKind } from "@/lib/wiki/types";
import type { DriverRepository } from "@/server/repositories/driver.repository";
import type { MediaAssetRow, MediaRepository } from "@/server/repositories/media.repository";
import type { SeasonRepository } from "@/server/repositories/season.repository";

/** How many of a season's top teams are tried for a backdrop photo. */
const SEASON_BACKDROP_CANDIDATES = 3;

function toImage(row: MediaAssetRow): LicensedImage {
  return {
    entityKind: row.entity_kind,
    entityId: row.entity_id,
    role: row.role,
    url: licensedMediaUrl(row.object_key, row.remote_url),
    width: row.width,
    height: row.height,
    fileTitle: row.file_title,
    pageUrl: row.source_page_url,
    license: row.license_code,
    licenseUrl: row.license_url,
    author: row.author,
    credit: row.credit_text,
  };
}

/** Licensed images, team backdrops and Wikipedia summaries. */
export class MediaService {
  private readonly media: MediaRepository;
  private readonly drivers: DriverRepository;
  private readonly seasons: SeasonRepository;

  constructor(media: MediaRepository, drivers: DriverRepository, seasons: SeasonRepository) {
    this.media = media;
    this.drivers = drivers;
    this.seasons = seasons;
  }

  /** Best licensed image of a role for one entity (preferred first, then quality). */
  async getPrimaryImage(kind: string, id: string, role: string): Promise<LicensedImage | null> {
    const row = await this.media.primaryImage(kind, id, role);
    return row ? toImage(row) : null;
  }

  /** Every licensed image shown on the site, for the credits page. */
  async getCreditedImages(): Promise<LicensedImage[]> {
    return (await this.media.allImages()).map(toImage);
  }

  async getWiki(kind: WikiEntityKind, id: string): Promise<EntityWiki | null> {
    const row = await this.media.wiki(kind, id);
    if (!row) return null;
    return {
      wikidataQid: row.wikidata_qid,
      enTitle: row.enwiki_title,
      faTitle: row.fawiki_title,
      summaryEn: row.summary_en,
      summaryFa: row.summary_fa,
    };
  }

  /**
   * For each season of a driver's career, a photo of the team they raced for most that year,
   * so a driver page never shows another team's car. Seasons without a team photo are left out.
   */
  async getDriverSeasonBackdrops(driverId: string): Promise<Record<number, TeamBackdrop>> {
    const mainTeam = await this.drivers.mainTeamBySeason(driverId);
    const photos = await this.teamBackdrops(mainTeam.values());
    const out: Record<number, TeamBackdrop> = {};
    for (const [year, teamId] of mainTeam) {
      const photo = photos.get(teamId);
      if (photo) out[year] = photo;
    }
    return out;
  }

  /** The team's own photo, if Commons has one. */
  async getTeamBackdrop(constructorId: string): Promise<TeamBackdrop | null> {
    return (await this.teamBackdrops([constructorId])).get(constructorId) ?? null;
  }

  /** Photo of the team that won the most races in a season (the season's defining car). */
  async getSeasonBackdrop(year: number): Promise<TeamBackdrop | null> {
    const ranked = await this.seasons.constructorsByWins(year);
    const photos = await this.teamBackdrops(ranked.slice(0, SEASON_BACKDROP_CANDIDATES));
    for (const id of ranked) {
      const photo = photos.get(id);
      if (photo) return photo;
    }
    return null;
  }

  private async teamBackdrops(constructorIds: Iterable<string>): Promise<Map<string, TeamBackdrop>> {
    const { photos, names } = await this.media.teamPhotos(constructorIds);
    const out = new Map<string, TeamBackdrop>();
    for (const row of photos) {
      if (out.has(row.entity_id)) continue;
      out.set(row.entity_id, {
        src: licensedMediaUrl(row.object_key, row.remote_url),
        credit: row.credit_text,
        pageUrl: row.source_page_url,
        teamId: row.entity_id,
        teamName: names.get(row.entity_id) ?? row.entity_id,
      });
    }
    return out;
  }
}
