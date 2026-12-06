import "server-only";
import { pointsToNumber } from "@/lib/format/decimal";
import type { DriverProfile } from "@/lib/driver/types";
import type { DriverProfileRecord, DriverRepository } from "@/server/repositories/driver.repository";
import type { PortraitRepository } from "@/server/repositories/portrait.repository";

function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Builds the driver profile view: identity, career totals, family and portraits. */
export class DriverProfileService {
  private readonly drivers: DriverRepository;
  private readonly portraits: PortraitRepository;

  constructor(drivers: DriverRepository, portraits: PortraitRepository) {
    this.drivers = drivers;
    this.portraits = portraits;
  }

  async getProfile(driverId: string): Promise<DriverProfile | null> {
    const record = await this.drivers.findProfile(driverId);
    if (!record) return null;

    const familyLinks = record.driver_family_relationship_driver_family_relationship_driver_idTodriver;
    const [familyPortraits, licensed] = await Promise.all([
      this.portraits.portraitMap(familyLinks.map((link) => link.other_driver_id)),
      this.portraits.licensedPortraits([record.id]),
    ]);

    const careerYears = record.season_driver.map((entry) => entry.year);
    const debutYear = careerYears[0] ?? new Date(record.date_of_birth).getFullYear();

    return {
      ...DriverProfileService.identity(record),
      careerTotals: DriverProfileService.careerTotals(record),
      careerYears,
      debutYear,
      defaultSeason: careerYears.at(-1) ?? debutYear,
      family: familyLinks.map((link) => {
        const other = link.driver_driver_family_relationship_other_driver_idTodriver;
        return {
          type: link.type,
          otherDriverId: link.other_driver_id,
          otherDriverName: other.full_name,
          otherDriverAbbreviation: other.abbreviation,
          nationalityAlpha2: other.country_driver_nationality_country_idTocountry?.alpha2_code ?? null,
          nationalityName: other.country_driver_nationality_country_idTocountry?.name ?? null,
          portraits: familyPortraits.records(link.other_driver_id),
        };
      }),
      portraits: [
        ...record.driver_portrait.map((portrait) => ({ seasonKey: portrait.season_key, objectKey: portrait.object_key })),
        ...(licensed.get(record.id) ?? []),
      ],
    };
  }

  private static identity(record: DriverProfileRecord) {
    const nationality = record.country_driver_nationality_country_idTocountry;
    const second = record.country_driver_second_nationality_country_idTocountry;
    return {
      id: record.id,
      name: record.name,
      fullName: record.full_name,
      firstName: record.first_name,
      lastName: record.last_name,
      abbreviation: record.abbreviation,
      permanentNumber: record.permanent_number,
      dateOfBirth: isoDate(record.date_of_birth),
      dateOfDeath: record.date_of_death ? isoDate(record.date_of_death) : null,
      placeOfBirth: record.place_of_birth,
      countryOfBirth: record.country_driver_country_of_birth_country_idTocountry.name,
      nationality: nationality.name,
      nationalityAlpha2: nationality.alpha2_code,
      secondNationality: second?.name ?? null,
      secondNationalityAlpha2: second?.alpha2_code ?? null,
    };
  }

  private static careerTotals(record: DriverProfileRecord): DriverProfile["careerTotals"] {
    return {
      championshipWins: record.total_championship_wins,
      raceWins: record.total_race_wins,
      podiums: record.total_podiums,
      polePositions: record.total_pole_positions,
      fastestLaps: record.total_fastest_laps,
      careerPoints: pointsToNumber(record.total_points),
      grandSlams: record.total_grand_slams,
      raceEntries: record.total_race_entries,
      raceStarts: record.total_race_starts,
      bestChampionshipPosition: record.best_championship_position,
      driverOfTheDay: record.total_driver_of_the_day,
    };
  }
}
