import { careerHref } from "@/lib/routes/career";

export function constructorHref(id: string, season?: number, tab?: string) {
  return careerHref("constructor", id, season, tab);
}
