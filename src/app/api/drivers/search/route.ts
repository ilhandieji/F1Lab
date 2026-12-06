import { searchDrivers } from "@/server/queries/driver";
import { createSearchRoute } from "../../_lib/search-route";

export const GET = createSearchRoute("drivers", searchDrivers);
