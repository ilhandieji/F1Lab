import type { SeasonCalendar } from "@/lib/grid/season-calendar";
import type { GridTabId, SeasonGrid } from "@/lib/grid/types";
import { ActivityView } from "./activity-view";
import { ConstructorStandings } from "./constructor-standings";
import { DriverGrid } from "./driver-grid";
import { SeasonCalendarView, SeasonProgressionView } from "./season-calendar";

export function GridViews({
  data,
  calendar,
  activeTab,
}: {
  data: SeasonGrid;
  calendar: SeasonCalendar;
  activeTab: GridTabId;
}) {
  return (
    <div className="animate-in fade-in duration-300 motion-reduce:animate-none">
      <div hidden={activeTab !== "drivers"}>
        <DriverGrid year={data.year} drivers={data.startingDrivers} />
      </div>
      <div hidden={activeTab !== "activity"}>
        <ActivityView activity={data.activity} year={data.year} />
      </div>
      <div hidden={activeTab !== "constructors"}>
        <ConstructorStandings
          year={data.year}
          standings={data.constructorStandings}
          note={data.constructorStandingsNote}
          emptyMessage={data.constructorStandingsEmptyMessage}
        />
      </div>
      <div hidden={activeTab !== "calendar"}>
        <SeasonCalendarView calendar={calendar} />
      </div>
      {activeTab === "progression" ? <SeasonProgressionView calendar={calendar} /> : null}
    </div>
  );
}
