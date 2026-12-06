import { ENTITY_ID_PATTERN } from "@/lib/cache/tags";

/** True for strings that can be an entity id; anything else cannot exist in the database. */
export function isEntityId(value: string): boolean {
  return ENTITY_ID_PATTERN.test(value);
}
