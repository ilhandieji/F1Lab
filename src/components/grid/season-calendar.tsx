import { useTranslations } from "next-intl";
import { DriverCell, TeamCell } from "@/components/archive/entity-cells";
import { DataTable, type DataColumn } from "@/components/archive/data-table";
import { Panel } from "@/components/archive/panel";
import { GrandPrixName } from "@/components/chrome/grand-prix-name";
import { Link } from "@/i18n/navigation";
import { circuitHref } from "@/lib/circuit/routes";
import type { CalendarRace, SeasonCalendar } from "@/lib/grid/season-calendar";
import { raceHref } from "@/lib/race/routes";
import { SeasonProgression } from "./season-progression";

export function SeasonCalendarView({ calendar }: { calendar: SeasonCalendar }) {
  const t = useTranslations("Grid");
  const race = useTranslations("Race");
  const { year } = calendar;

  const columns: DataColumn<CalendarRace>[] = [
    { key: "round", header: race("colPos"), cell: (row) => <span className="font-black tabular-nums">{row.round}</span>, className: "w-12" },
    {
      key: "date",
      header: race("date"),
      cell: (row) => <span className="tabular-nums text-white/65">{row.date}</span>,
      className: "w-28",
    },
    {
      key: "gp",
      header: race("colGrandPrix"),
      cell: (row) => (
        <span className="inline-flex items-center gap-2">
          <GrandPrixName
            name={row.grandPrixName}
            countryAlpha2={row.countryAlpha2}
            countryName={row.countryName}
            href={raceHref(year, row.round)}
          />
          {row.hasSprint ? (
            <span className="rounded-sm border border-white/25 px-1 py-0.5 text-[10px] font-bold uppercase text-white/70">
              {race("tabSprint")}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "circuit",
      header: race("circuit"),
      cell: (row) => (
        <Link href={circuitHref(row.circuitId)} lang="en" className="text-white/70 hover:text-red-300">
          {row.circuitName}
        </Link>
      ),
    },
    {
      key: "winner",
      header: t("winner"),
      cell: (row) => (row.winner ? <DriverCell driver={row.winner} season={year} /> : <span className="text-white/35">—</span>),
    },
    {
      key: "team",
      header: race("colTeam"),
      cell: (row) => (row.winnerTeam ? <TeamCell team={row.winnerTeam} season={year} /> : <span className="text-white/35">—</span>),
    },
  ];

  return (
    <Panel kicker={year} title={t("calendarTitle")}>
      <DataTable columns={columns} rows={calendar.races} rowKey={(row) => String(row.round)} minWidth="56rem" />
    </Panel>
  );
}

export function SeasonProgressionView({ calendar }: { calendar: SeasonCalendar }) {
  const t = useTranslations("Grid");
  return (
    <Panel kicker={calendar.year} title={t("progressionTitle")}>
      <p className="mb-3 text-xs text-white/55">{t("progressionNote")}</p>
      <SeasonProgression year={calendar.year} races={calendar.races} progression={calendar.progression} />
    </Panel>
  );
}
