import "server-only";
import { prisma } from "@/server/db/client";
import { ArchiveStatsRepository } from "@/server/repositories/archive-stats.repository";
import { CircuitRepository } from "@/server/repositories/circuit.repository";
import { ConstructorRepository } from "@/server/repositories/constructor.repository";
import { DriverRepository } from "@/server/repositories/driver.repository";
import { ManufacturerRepository } from "@/server/repositories/manufacturer.repository";
import { MediaRepository } from "@/server/repositories/media.repository";
import { PortraitRepository } from "@/server/repositories/portrait.repository";
import { RaceRepository } from "@/server/repositories/race.repository";
import { RecordsRepository } from "@/server/repositories/records.repository";
import { SeasonRepository } from "@/server/repositories/season.repository";
import { LandingService } from "@/server/services/archive/landing.service";
import { ManufacturerService } from "@/server/services/archive/manufacturer.service";
import { MediaService } from "@/server/services/archive/media.service";
import { RecordsService } from "@/server/services/archive/records.service";
import { SitemapService } from "@/server/services/archive/sitemap.service";
import { CircuitService } from "@/server/services/circuit/circuit.service";
import { ConstructorProfileService } from "@/server/services/constructor/constructor-profile.service";
import { ConstructorSeasonService } from "@/server/services/constructor/constructor-season.service";
import { DriverProfileService } from "@/server/services/driver/driver-profile.service";
import { DriverSeasonService } from "@/server/services/driver/driver-season.service";
import { RaceLapService } from "@/server/services/race/race-lap.service";
import { RaceWeekendService } from "@/server/services/race/race-weekend.service";
import { SeasonCalendarService } from "@/server/services/season/season-calendar.service";
import { SeasonGridService } from "@/server/services/season/season-grid.service";
import { ConstructorSearch } from "@/server/services/search/constructor-search";
import { DriverSearch } from "@/server/services/search/driver-search";

/**
 * Composition root: the one place that wires repositories into services.
 * Everything is stateless, so a single instance of each is shared by all requests.
 */
function createContainer() {
  const repositories = {
    drivers: new DriverRepository(prisma),
    constructors: new ConstructorRepository(prisma),
    portraits: new PortraitRepository(prisma),
    circuits: new CircuitRepository(prisma),
    seasons: new SeasonRepository(prisma),
    races: new RaceRepository(prisma),
    records: new RecordsRepository(prisma),
    manufacturers: new ManufacturerRepository(prisma),
    stats: new ArchiveStatsRepository(prisma),
    media: new MediaRepository(prisma),
  };
  const { drivers, constructors, portraits, circuits, seasons, races } = repositories;

  return {
    repositories,
    driverProfiles: new DriverProfileService(drivers, portraits),
    driverSeasons: new DriverSeasonService(drivers),
    driverSearch: new DriverSearch(drivers, portraits),
    constructorProfiles: new ConstructorProfileService(constructors),
    constructorSeasons: new ConstructorSeasonService(constructors, portraits),
    constructorSearch: new ConstructorSearch(constructors),
    circuits: new CircuitService(circuits),
    seasonGrids: new SeasonGridService(seasons, portraits),
    seasonCalendars: new SeasonCalendarService(seasons),
    raceWeekends: new RaceWeekendService(races),
    raceLaps: new RaceLapService(races),
    records: new RecordsService(repositories.records),
    manufacturers: new ManufacturerService(repositories.manufacturers),
    landing: new LandingService(repositories.stats),
    sitemap: new SitemapService(repositories.stats),
    media: new MediaService(repositories.media, drivers, seasons),
  };
}

export type Container = ReturnType<typeof createContainer>;

let instance: Container | null = null;

/** The shared container, created on first use. */
export function services(): Container {
  instance ??= createContainer();
  return instance;
}
