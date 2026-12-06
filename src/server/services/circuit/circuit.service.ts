import "server-only";
import type { CircuitGeometry, CircuitLayout, CircuitLeader, CircuitProfile, CircuitRaceRow, CircuitSearchHit, CircuitSummary } from "@/lib/circuit/types";
import { pointsToNumber } from "@/lib/format/decimal";
import type { TeamInfo } from "@/lib/grid/types";
import { grandPrixDisplayName } from "@/lib/race/grand-prix-display";
import type { RaceDriverRef } from "@/lib/race/types";
import { MIN_SEARCH_QUERY_LENGTH, SEARCH_RESULT_LIMIT } from "@/lib/search/name-query";
import { getTeamLogo } from "@/lib/media/team-logos";
import type { CircuitDetailRecord, CircuitRepository } from "@/server/repositories/circuit.repository";

/** A track outline needs at least this many points to draw. */
const MIN_GEOMETRY_POINTS = 3;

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

/** Turns one circuit's detail records into the profile view. */
class CircuitProfileBuilder {
  private readonly records: CircuitDetailRecord;
  private readonly drivers: Map<string, RaceDriverRef>;
  private readonly constructorNames: Map<string, string>;

  constructor(records: CircuitDetailRecord) {
    this.records = records;
    const countries = records.countries;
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
    this.constructorNames = records.constructorNames;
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
    const country = countries.get(circuit.country_id);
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

/** Circuit index, circuit profiles, track outlines and circuit search. */
export class CircuitService {
  private readonly circuits: CircuitRepository;

  constructor(circuits: CircuitRepository) {
    this.circuits = circuits;
  }

  async getProfile(circuitId: string): Promise<CircuitProfile | null> {
    const records = await this.circuits.findDetail(circuitId);
    return records ? new CircuitProfileBuilder(records).assemble() : null;
  }

  async getList(): Promise<CircuitSummary[]> {
    const { circuits, years, countries, continents } = await this.circuits.findAll();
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

  async getGeometry(circuitId: string): Promise<CircuitGeometry | null> {
    const row = await this.circuits.findGeometry(circuitId);
    const geo = row?.geojson as { type?: string; coordinates?: unknown } | undefined;
    if (!geo || geo.type !== "LineString" || !Array.isArray(geo.coordinates)) return null;
    const coordinates = geo.coordinates.filter(
      (p): p is [number, number] => Array.isArray(p) && typeof p[0] === "number" && typeof p[1] === "number",
    );
    return coordinates.length >= MIN_GEOMETRY_POINTS ? { coordinates, lengthM: row?.length_m ?? null } : null;
  }

  async search(query: string): Promise<CircuitSearchHit[]> {
    const q = query.trim();
    if (q.length < MIN_SEARCH_QUERY_LENGTH) return [];
    const rows = await this.circuits.search(q, SEARCH_RESULT_LIMIT);
    return rows.map(({ circuit, country }) => ({
      id: circuit.id,
      name: circuit.name,
      placeName: circuit.place_name,
      countryAlpha2: country.alpha2Code,
      countryName: country.name,
      totalRacesHeld: circuit.total_races_held,
    }));
  }
}
