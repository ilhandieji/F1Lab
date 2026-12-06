import "server-only";
import { Repository } from "./repository";

export class CircuitRepository extends Repository {
  /** Every circuit with its year span, countries and continents, for the circuit index. */
  async findAll() {
    const [circuits, years, countries, continents] = await Promise.all([
      this.db.circuit.findMany({ orderBy: { name: "asc" } }),
      this.db.race.groupBy({ by: ["circuit_id"], _min: { year: true }, _max: { year: true } }),
      this.db.country.findMany(),
      this.db.continent.findMany(),
    ]);
    return { circuits, years, countries, continents };
  }

  /** One circuit with its races, layouts and the winner/pole/fastest-lap rows of each race. */
  async findDetail(circuitId: string) {
    const circuit = await this.db.circuit.findUnique({ where: { id: circuitId } });
    if (!circuit) return null;

    const [races, layouts] = await Promise.all([
      this.db.race.findMany({
        where: { circuit_id: circuitId },
        orderBy: [{ year: "desc" }, { round: "desc" }],
        select: {
          id: true,
          year: true,
          round: true,
          official_name: true,
          circuit_layout_id: true,
          grand_prix: { select: { short_name: true } },
        },
      }),
      this.db.circuit_layout.findMany({ where: { circuit_id: circuitId }, orderBy: { id: "asc" } }),
    ]);

    const raceIds = races.map((race) => race.id);
    const keyRows = raceIds.length
      ? await this.db.race_data.findMany({
          where: {
            race_id: { in: raceIds },
            type: "RACE_RESULT",
            OR: [{ position_number: 1 }, { race_pole_position: true }, { race_fastest_lap: true }],
          },
          // No `select`: race_data has a `constructor` relation that breaks Prisma's select typing.
        })
      : [];

    const [drivers, constructorNames] = await Promise.all([
      this.db.driver.findMany({
        where: { id: { in: [...new Set(keyRows.map((row) => row.driver_id))] } },
        select: { id: true, name: true, abbreviation: true, nationality_country_id: true },
      }),
      this.constructorNames(keyRows.map((row) => row.constructor_id)),
    ]);
    const countries = await this.countriesById([circuit.country_id, ...drivers.map((d) => d.nationality_country_id)]);
    const continentId = countries.get(circuit.country_id)?.continent_id;
    const continent = continentId ? await this.db.continent.findUnique({ where: { id: continentId } }) : null;

    return { circuit, races, layouts, keyRows, drivers, constructorNames, countries, continentName: continent?.name ?? null };
  }

  /** Circuits whose name, place or former names contain the query, busiest first. */
  async search(query: string, limit: number) {
    const match = { contains: query, mode: "insensitive" as const };
    const circuits = await this.db.circuit.findMany({
      where: { OR: [{ name: match }, { full_name: match }, { place_name: match }, { previous_names: match }] },
      orderBy: [{ total_races_held: "desc" }, { name: "asc" }],
      take: limit,
    });
    const countries = await this.countriesById(circuits.map((circuit) => circuit.country_id));
    return circuits.map((circuit) => ({ circuit, country: Repository.countryRef(countries, circuit.country_id) }));
  }

  /** Track outline (GeoJSON) written by scripts/ingest/circuit-geometry.mjs. */
  async findGeometry(circuitId: string) {
    return this.db.circuit_geometry.findUnique({ where: { circuit_id: circuitId } });
  }
}

export type CircuitDetailRecord = NonNullable<Awaited<ReturnType<CircuitRepository["findDetail"]>>>;
export type CircuitListRecord = Awaited<ReturnType<CircuitRepository["findAll"]>>;
