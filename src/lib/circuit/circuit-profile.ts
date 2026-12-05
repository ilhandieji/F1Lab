import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, entityTag } from "@/lib/cache/tags";
import { pointsToNumber } from "@/lib/decimal";
import type { TeamInfo } from "@/lib/grid/types";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type { RaceDriverRef } from "@/lib/race/types";
import { getTeamLogo } from "@/lib/team-logos";
import { getCircuitListRecords, getCircuitRecords, type CircuitRecords } from "./circuit-records";
import type { CircuitLayout, CircuitLeader, CircuitProfile, CircuitRaceRow, CircuitSummary } from "./types";

const LEADER_LIMIT = 5;

function leaders<T>(counts: Map<string, number>, resolve: (id: string) => T | null): CircuitLeader<T>[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, LEADER_LIMIT)
    .flatMap(([id, count]) => {
      const entity = resolve(id);
      return entity ? [{ entity, count }] : [];
    });
}

function increment(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

class CircuitProfileService {
  private readonly drivers: Map<string, RaceDriverRef>;
  private readonly constructorNames: Map<string, string>;

  constructor(private readonly records: CircuitRecords) {
    const countries = new Map(records.countries.map((c) => [c.id, c]));
    this.drivers = new Map(
      records.drivers.map((driver) => {
        const country = countries.get(driver.nationality_country_id);
        return [
          driver.id,
          {
            id: driver.id,
            name: driver.name,
            abbreviation: driver.abbreviation,
            nationalityAlpha2: country?.alpha2_code ?? null,
            nationalityName: country?.name ?? null,
          },
        ];
      }),
    );
    this.constructorNames = new Map(records.constructors.map((c) => [c.id, c.name]));
  }

  private team(id: string, year: number): TeamInfo {
    const logo = getTeamLogo(id, year);
    return {
      id,
      name: this.constructorNames.get(id) ?? id,
      logoPath: logo?.src ?? null,
      lightLogo: logo?.light ?? false,
    };
  }

  assemble(): CircuitProfile {
    const { circuit, races, layouts, keyRows, countries, continentName } = this.records;
    const country = countries.find((c) => c.id === circuit.country_id);
    const rowsByRace = Map.groupBy(keyRows, (row) => row.race_id);
    const driverWins = new Map<string, number>();
    const driverPoles = new Map<string, number>();
    const teamWins = new Map<string, number>();
    const latestTeamYear = new Map<string, number>();

    const raceRows: CircuitRaceRow[] = races.map((race) => {
      const rows = rowsByRace.get(race.id) ?? [];
      const winner = rows.find((row) => row.position_number === 1);
      const pole = rows.find((row) => row.race_pole_position);
      const fastest = rows.find((row) => row.race_fastest_lap);
      if (winner) {
        increment(driverWins, winner.driver_id);
        increment(teamWins, winner.constructor_id);
        latestTeamYear.set(winner.constructor_id, Math.max(latestTeamYear.get(winner.constructor_id) ?? 0, race.year));
      }
      if (pole) increment(driverPoles, pole.driver_id);
      return {
        year: race.year,
        round: race.round,
        grandPrixName: grandPrixDisplayName(race),
        layoutId: race.circuit_layout_id,
        winner: winner ? (this.drivers.get(winner.driver_id) ?? null) : null,
        winnerTeam: winner ? this.team(winner.constructor_id, race.year) : null,
        poleSitter: pole ? (this.drivers.get(pole.driver_id) ?? null) : null,
        fastestLap: fastest ? (this.drivers.get(fastest.driver_id) ?? null) : null,
      };
    });

    const yearsByLayout = new Map<string, Set<number>>();
    for (const race of races) {
      const set = yearsByLayout.get(race.circuit_layout_id) ?? new Set<number>();
      set.add(race.year);
      yearsByLayout.set(race.circuit_layout_id, set);
    }
    const layoutRows: CircuitLayout[] = layouts
      .map((layout) => ({
        id: layout.id,
        length: pointsToNumber(layout.length),
        turns: layout.turns,
        years: [...(yearsByLayout.get(layout.id) ?? [])].sort((a, b) => a - b),
      }))
      .sort((a, b) => (a.years[0] ?? 9999) - (b.years[0] ?? 9999));

    const years = races.map((race) => race.year);
    return {
      id: circuit.id,
      name: circuit.name,
      fullName: circuit.full_name,
      previousNames: circuit.previous_names,
      placeName: circuit.place_name,
      countryAlpha2: country?.alpha2_code ?? null,
      countryName: country?.name ?? null,
      continentName,
      type: circuit.type,
      direction: circuit.direction,
      latitude: pointsToNumber(circuit.latitude),
      longitude: pointsToNumber(circuit.longitude),
      length: pointsToNumber(circuit.length),
      turns: circuit.turns,
      totalRacesHeld: circuit.total_races_held,
      firstYear: years.length ? Math.min(...years) : null,
      lastYear: years.length ? Math.max(...years) : null,
      layouts: layoutRows,
      races: raceRows,
      topDriverWins: leaders(driverWins, (id) => this.drivers.get(id) ?? null),
      topDriverPoles: leaders(driverPoles, (id) => this.drivers.get(id) ?? null),
      topTeamWins: leaders(teamWins, (id) => this.team(id, latestTeamYear.get(id) ?? 0)),
    };
  }
}

export async function getCircuitProfile(circuitId: string): Promise<CircuitProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db, entityTag.circuit(circuitId));
  const records = await getCircuitRecords(circuitId);
  return records ? new CircuitProfileService(records).assemble() : null;
}

export async function getCircuitList(): Promise<CircuitSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.f1db);
  const { circuits, years, countries, continents } = await getCircuitListRecords();
  const countryById = new Map(countries.map((c) => [c.id, c]));
  const continentById = new Map(continents.map((c) => [c.id, c.name]));
  const yearsById = new Map(years.map((row) => [row.circuit_id, row]));

  return circuits
    .map((circuit) => {
      const country = countryById.get(circuit.country_id);
      const span = yearsById.get(circuit.id);
      return {
        id: circuit.id,
        name: circuit.name,
        placeName: circuit.place_name,
        countryAlpha2: country?.alpha2_code ?? null,
        countryName: country?.name ?? null,
        continentName: country ? (continentById.get(country.continent_id) ?? null) : null,
        type: circuit.type,
        totalRacesHeld: circuit.total_races_held,
        firstYear: span?._min.year ?? null,
        lastYear: span?._max.year ?? null,
      };
    })
    .sort((a, b) => b.totalRacesHeld - a.totalRacesHeld || a.name.localeCompare(b.name));
}
