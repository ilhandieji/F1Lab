import type { SeasonCalendar } from "@/lib/grid/season-calendar";
import type { GridTabId, SeasonGrid } from "@/lib/grid/types";
import { GridViews } from "./grid-views";

export function GridExplorer({
  data,
  calendar,
  activeTab,
}: {
  data: SeasonGrid;
  calendar: SeasonCalendar;
  activeTab: GridTabId;
}) {
  return <GridViews data={data} calendar={calendar} activeTab={activeTab} />;
}
