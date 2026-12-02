import { prisma } from "@/lib/prisma";
import { MIN_SEARCH_QUERY_LENGTH, SEARCH_RESULT_LIMIT } from "@/lib/search/name-query";
import type { CircuitSearchHit } from "./types";

export async function searchCircuits(query: string): Promise<CircuitSearchHit[]> {
  const q = query.trim();
  if (q.length < MIN_SEARCH_QUERY_LENGTH) return [];
  const match = { contains: q, mode: "insensitive" as const };
  const circuits = await prisma.circuit.findMany({
    where: { OR: [{ name: match }, { full_name: match }, { place_name: match }, { previous_names: match }] },
    orderBy: [{ total_races_held: "desc" }, { name: "asc" }],
    take: SEARCH_RESULT_LIMIT,
  });
  const countries = await prisma.country.findMany({
    where: { id: { in: [...new Set(circuits.map((c) => c.country_id))] } },
  });
  const countryById = new Map(countries.map((c) => [c.id, c]));
  return circuits.map((circuit) => ({
    id: circuit.id,
    name: circuit.name,
    placeName: circuit.place_name,
    countryAlpha2: countryById.get(circuit.country_id)?.alpha2_code ?? null,
    countryName: countryById.get(circuit.country_id)?.name ?? null,
    totalRacesHeld: circuit.total_races_held,
  }));
}
