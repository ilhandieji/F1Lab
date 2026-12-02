import { prisma } from "@/lib/prisma";

export async function getCircuitListRecords() {
  const [circuits, years, countries, continents] = await Promise.all([
    prisma.circuit.findMany({ orderBy: { name: "asc" } }),
    prisma.race.groupBy({ by: ["circuit_id"], _min: { year: true }, _max: { year: true } }),
    prisma.country.findMany(),
    prisma.continent.findMany(),
  ]);
  return { circuits, years, countries, continents };
}

export async function getCircuitRecords(circuitId: string) {
  const circuit = await prisma.circuit.findUnique({ where: { id: circuitId } });
  if (!circuit) return null;

  const [races, layouts] = await Promise.all([
    prisma.race.findMany({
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
    prisma.circuit_layout.findMany({ where: { circuit_id: circuitId }, orderBy: { id: "asc" } }),
  ]);

  const raceIds = races.map((race) => race.id);
  const keyRows = raceIds.length
    ? await prisma.race_data.findMany({
        where: {
          race_id: { in: raceIds },
          type: "RACE_RESULT",
          OR: [{ position_number: 1 }, { race_pole_position: true }, { race_fastest_lap: true }],
        },
        // No `select`: race_data has a `constructor` relation that breaks Prisma's select typing.
      })
    : [];

  const driverIds = [...new Set(keyRows.map((row) => row.driver_id))];
  const constructorIds = [...new Set(keyRows.map((row) => row.constructor_id))];
  const [drivers, constructors] = await Promise.all([
    prisma.driver.findMany({
      where: { id: { in: driverIds } },
      select: { id: true, name: true, abbreviation: true, nationality_country_id: true },
    }),
    prisma["constructor"].findMany({ where: { id: { in: constructorIds } } }),
  ]);
  const countryIds = new Set<string>([circuit.country_id, ...drivers.map((d) => d.nationality_country_id)]);
  const countries = await prisma.country.findMany({ where: { id: { in: [...countryIds] } } });
  const continent = countries.find((c) => c.id === circuit.country_id)?.continent_id;
  const continentRow = continent ? await prisma.continent.findUnique({ where: { id: continent } }) : null;

  return { circuit, races, layouts, keyRows, drivers, constructors, countries, continentName: continentRow?.name ?? null };
}

export type CircuitRecords = NonNullable<Awaited<ReturnType<typeof getCircuitRecords>>>;
