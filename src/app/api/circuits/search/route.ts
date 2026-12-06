import { searchCircuits } from "@/server/queries/circuit";
import { createSearchRoute } from "../../_lib/search-route";

export const GET = createSearchRoute("circuits", searchCircuits);
