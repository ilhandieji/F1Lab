import { prisma } from "@/lib/prisma";

const driverSelect = {
  id: true,
  name: true,
  abbreviation: true,
  nationality_country_id: true,
} as const;

export async function getRaceRecords(year: number, round: number) {
  const race = await prisma.race.findUnique({
    where: { year_round: { year, round } },
    include: {
      grand_prix: { select: { short_name: true } },
      circuit: {
        select: { id: true, name: true, place_name: true, country_id: true, type: true },
      },
    },
  });
  if (!race) return null;

  const [rows, driverStandings, constructorStandings, roundsInSeason, previous, next] = await Promise.all([
    prisma.race_data.findMany({
      where: { race_id: race.id },
      orderBy: [{ type: "asc" }, { position_display_order: "asc" }],
    }),
    prisma.race_driver_standing.findMany({
      where: { race_id: race.id },
      orderBy: { position_display_order: "asc" },
      include: { driver: { select: driverSelect } },
    }),
    prisma.race_constructor_standing.findMany({
      where: { race_id: race.id },
      orderBy: { position_display_order: "asc" },
    }),
    prisma.race.count({ where: { year } }),
    prisma.race.findFirst({
      where: { OR: [{ year, round: { lt: round } }, { year: { lt: year } }] },
      orderBy: [{ year: "desc" }, { round: "desc" }],
      select: { year: true, round: true, official_name: true, grand_prix: { select: { short_name: true } } },
    }),
    prisma.race.findFirst({
      where: { OR: [{ year, round: { gt: round } }, { year: { gt: year } }] },
      orderBy: [{ year: "asc" }, { round: "asc" }],
      select: { year: true, round: true, official_name: true, grand_prix: { select: { short_name: true } } },
    }),
  ]);

  const standingDriverIds = new Set(driverStandings.map((row) => row.driver_id));
  const missingDriverIds = [...new Set(rows.map((row) => row.driver_id))].filter(
    (id) => !standingDriverIds.has(id),
  );
  const extraDrivers = missingDriverIds.length
    ? await prisma.driver.findMany({ where: { id: { in: missingDriverIds } }, select: driverSelect })
    : [];
  const drivers = new Map<string, (typeof extraDrivers)[number]>();
  for (const row of driverStandings) drivers.set(row.driver.id, row.driver);
  for (const driver of extraDrivers) drivers.set(driver.id, driver);

  const countryIds = new Set<string>([race.circuit.country_id]);
  for (const driver of drivers.values()) countryIds.add(driver.nationality_country_id);
  const constructorIds = new Set<string>();
  for (const row of rows) constructorIds.add(row.constructor_id);
  for (const row of constructorStandings) constructorIds.add(row.constructor_id);

  // `constructor` clashes with Object.prototype in Prisma's select types, so load
  // constructors and countries as whole rows instead of nested selects.
  const [countries, constructors] = await Promise.all([
    prisma.country.findMany({ where: { id: { in: [...countryIds] } } }),
    prisma["constructor"].findMany({ where: { id: { in: [...constructorIds] } } }),
  ]);

  return {
    race,
    rows,
    driverStandings,
    constructorStandings,
    roundsInSeason,
    previous,
    next,
    countries,
    drivers,
    constructorNames: new Map(constructors.map((entry) => [entry.id, entry.name])),
  };
}

export type RaceRecords = NonNullable<Awaited<ReturnType<typeof getRaceRecords>>>;
