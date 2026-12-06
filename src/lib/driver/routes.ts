import { careerHref } from "@/lib/routes/career";

export function driverHref(id: string, season?: number, tab?: string) {
  return careerHref("driver", id, season, tab);
}
