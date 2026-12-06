import { searchConstructors } from "@/server/queries/constructor";
import { createSearchRoute } from "../../_lib/search-route";

export const GET = createSearchRoute("constructors", searchConstructors);
