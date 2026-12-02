import { useTranslations } from "next-intl";
import { ResultMarks } from "@/components/chrome/result-marks";
import { DataTable, type DataColumn } from "@/components/archive/data-table";
import { DriverCell, Mono, TeamCell } from "@/components/archive/entity-cells";
import { Panel } from "@/components/archive/panel";
import type { RaceLapData } from "@/lib/race/race-laps";
import { RaceLapCharts } from "./race-lap-charts";
import { RaceStrategy } from "./race-strategy";
import type {
  ConstructorStandingRow,
  DriverOfTheDayRow,
  DriverStandingRow,
  FastestLapRow,
  GridRow,
  PitStopRow,
  PracticeSession,
  QualifyingRow,
  RaceResultRow,
  RaceTabId,
  RaceWeekend,
  TimedRow,
} from "@/lib/race/types";

type Translator = ReturnType<typeof useTranslations<"Race">>;

type Positioned = { position: string; carNumber: string; driver: RaceResultRow["driver"]; team: RaceResultRow["team"] };

function identityColumns<T extends Positioned>(t: Translator, year: number): DataColumn<T>[] {
  return [
    {
      key: "pos",
      header: t("colPos"),
      cell: (row) => <span className="font-black tabular-nums text-white">{row.position}</span>,
      className: "w-12",
    },
    { key: "no", header: t("colNo"), cell: (row) => <Mono muted>{row.carNumber}</Mono>, className: "w-12" },
    { key: "driver", header: t("colDriver"), cell: (row) => <DriverCell driver={row.driver} season={year} /> },
    { key: "team", header: t("colTeam"), cell: (row) => <TeamCell team={row.team} season={year} /> },
  ];
}

function signed(value: number | null) {
  if (value === null || value === 0) return value === 0 ? "0" : null;
  return value > 0 ? `+${value}` : String(value);
}

function ResultsTable({ rows, year, t }: { rows: RaceResultRow[]; year: number; t: Translator }) {
  const columns: DataColumn<RaceResultRow>[] = [
    ...identityColumns<RaceResultRow>(t, year),
    { key: "laps", header: t("colLaps"), cell: (row) => <Mono muted>{row.laps}</Mono>, align: "end" },
    {
      key: "time",
      header: t("colTime"),
      cell: (row) => {
        // Winner shows total race time, everyone else the gap, as on official classifications.
        const value = row.positionNumber === 1 ? row.time : (row.gap ?? row.time);
        return value ? (
          <Mono>{value}</Mono>
        ) : (
          <span lang="en" className="text-amber-200/90">{row.retiredReason ?? "—"}</span>
        );
      },
    },
    { key: "grid", header: t("colGrid"), cell: (row) => <Mono muted>{row.grid}</Mono>, align: "end" },
    {
      key: "gained",
      header: t("colGained"),
      cell: (row) => {
        const value = signed(row.positionsGained);
        const tone =
          row.positionsGained && row.positionsGained > 0
            ? "text-emerald-300"
            : row.positionsGained && row.positionsGained < 0
              ? "text-red-300"
              : "text-white/60";
        return value ? <span className={`tabular-nums ${tone}`}>{value}</span> : <Mono>{null}</Mono>;
      },
      align: "end",
    },
    { key: "stops", header: t("colStops"), cell: (row) => <Mono muted>{row.pitStops}</Mono>, align: "end" },
    {
      key: "marks",
      header: "",
      cell: (row) => (
        <span className="whitespace-nowrap">
          <ResultMarks pole={row.pole} fastestLap={row.fastestLap} />
          {row.driverOfTheDay ? (
            <span className="ms-1 rounded-sm border border-sky-400/40 px-1 py-0.5 text-[11px] font-bold uppercase text-sky-200">
              {t("dotd")}
            </span>
          ) : null}
          {row.grandSlam ? (
            <span className="ms-1 rounded-sm border border-amber-300/50 px-1 py-0.5 text-[11px] font-bold uppercase text-amber-200">
              GS
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "pts",
      header: t("colPoints"),
      cell: (row) => <span className="font-black tabular-nums text-white">{row.points || "—"}</span>,
      align: "end",
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row, index) => `${row.driver.id}-${index}`}
      minWidth="52rem"
      emptyText={t("noResults")}
    />
  );
}

function TimedTable({ rows, year, t }: { rows: TimedRow[]; year: number; t: Translator }) {
  const columns: DataColumn<TimedRow>[] = [
    ...identityColumns<TimedRow>(t, year),
    { key: "time", header: t("colTime"), cell: (row) => <Mono>{row.time}</Mono> },
    { key: "gap", header: t("colGap"), cell: (row) => <Mono muted>{row.gap}</Mono> },
    { key: "laps", header: t("colLaps"), cell: (row) => <Mono muted>{row.laps}</Mono>, align: "end" },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(row, i) => `${row.driver.id}-${i}`} />;
}

function QualifyingTable({ rows, year, t }: { rows: QualifyingRow[]; year: number; t: Translator }) {
  const hasSplits = rows.some((row) => row.q1 || row.q2 || row.q3);
  const columns: DataColumn<QualifyingRow>[] = hasSplits
    ? [
        ...identityColumns<QualifyingRow>(t, year),
        { key: "q1", header: t("colQ1"), cell: (row) => <Mono muted>{row.q1}</Mono> },
        { key: "q2", header: t("colQ2"), cell: (row) => <Mono muted>{row.q2}</Mono> },
        { key: "q3", header: t("colQ3"), cell: (row) => <Mono>{row.q3}</Mono> },
        { key: "laps", header: t("colLaps"), cell: (row) => <Mono muted>{row.laps}</Mono>, align: "end" },
      ]
    : [
        ...identityColumns<QualifyingRow>(t, year),
        { key: "time", header: t("colTime"), cell: (row) => <Mono>{row.time}</Mono> },
        { key: "gap", header: t("colGap"), cell: (row) => <Mono muted>{row.gap}</Mono> },
        { key: "laps", header: t("colLaps"), cell: (row) => <Mono muted>{row.laps}</Mono>, align: "end" },
      ];
  return <DataTable columns={columns} rows={rows} rowKey={(row, i) => `${row.driver.id}-${i}`} minWidth="46rem" />;
}

function GridTable({ rows, year, t }: { rows: GridRow[]; year: number; t: Translator }) {
  const columns: DataColumn<GridRow>[] = [
    ...identityColumns<GridRow>(t, year),
    { key: "qualified", header: t("colQualified"), cell: (row) => <Mono muted>{row.qualifyingPosition}</Mono>, align: "end" },
    {
      key: "penalty",
      header: t("colPenalty"),
      cell: (row) => (row.penalty ? <span lang="en" className="text-amber-200/90">{row.penalty}</span> : <Mono>{null}</Mono>),
    },
    { key: "time", header: t("colTime"), cell: (row) => <Mono muted>{row.time}</Mono> },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(row, i) => `${row.driver.id}-${i}`} />;
}

function PitStopsTable({ rows, year, t }: { rows: PitStopRow[]; year: number; t: Translator }) {
  const columns: DataColumn<PitStopRow>[] = [
    { key: "lap", header: t("colLap"), cell: (row) => <Mono>{row.lap}</Mono>, className: "w-14" },
    { key: "no", header: t("colNo"), cell: (row) => <Mono muted>{row.carNumber}</Mono>, className: "w-12" },
    { key: "driver", header: t("colDriver"), cell: (row) => <DriverCell driver={row.driver} season={year} /> },
    { key: "team", header: t("colTeam"), cell: (row) => <TeamCell team={row.team} season={year} /> },
    { key: "stop", header: t("colStop"), cell: (row) => <Mono muted>{row.stop}</Mono>, align: "end" },
    { key: "duration", header: t("colDuration"), cell: (row) => <Mono>{row.duration}</Mono>, align: "end" },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(row) => `${row.driver.id}-${row.stop}`} />;
}

function FastestLapsTable({ rows, year, t }: { rows: FastestLapRow[]; year: number; t: Translator }) {
  const columns: DataColumn<FastestLapRow>[] = [
    ...identityColumns<FastestLapRow>(t, year),
    { key: "lap", header: t("colLap"), cell: (row) => <Mono muted>{row.lap}</Mono>, align: "end" },
    { key: "time", header: t("colTime"), cell: (row) => <Mono>{row.time}</Mono> },
    { key: "gap", header: t("colGap"), cell: (row) => <Mono muted>{row.gap}</Mono> },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(row, i) => `${row.driver.id}-${i}`} />;
}

function DriverOfTheDayTable({ rows, year, t }: { rows: DriverOfTheDayRow[]; year: number; t: Translator }) {
  const columns: DataColumn<DriverOfTheDayRow>[] = [
    ...identityColumns<DriverOfTheDayRow>(t, year),
    {
      key: "share",
      header: t("colShare"),
      cell: (row) => <Mono>{row.percentage === null ? null : `${row.percentage}%`}</Mono>,
      align: "end",
    },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(row, i) => `${row.driver.id}-${i}`} minWidth="32rem" />;
}

function StandingsTables({
  drivers,
  constructors,
  year,
  t,
}: {
  drivers: DriverStandingRow[];
  constructors: ConstructorStandingRow[];
  year: number;
  t: Translator;
}) {
  const gained = (value: number | null) => <Mono muted>{signed(value)}</Mono>;
  const driverColumns: DataColumn<DriverStandingRow>[] = [
    { key: "pos", header: t("colPos"), cell: (row) => <span className="font-black tabular-nums">{row.position}</span>, className: "w-12" },
    { key: "driver", header: t("colDriver"), cell: (row) => <DriverCell driver={row.driver} season={year} /> },
    { key: "gained", header: t("colGained"), cell: (row) => gained(row.positionsGained), align: "end" },
    {
      key: "pts",
      header: t("colPoints"),
      cell: (row) => <span className={`font-black tabular-nums ${row.championshipWon ? "text-amber-200" : ""}`}>{row.points}</span>,
      align: "end",
    },
  ];
  const constructorColumns: DataColumn<ConstructorStandingRow>[] = [
    { key: "pos", header: t("colPos"), cell: (row) => <span className="font-black tabular-nums">{row.position}</span>, className: "w-12" },
    { key: "team", header: t("colTeam"), cell: (row) => <TeamCell team={row.team} season={year} /> },
    { key: "gained", header: t("colGained"), cell: (row) => gained(row.positionsGained), align: "end" },
    {
      key: "pts",
      header: t("colPoints"),
      cell: (row) => <span className={`font-black tabular-nums ${row.championshipWon ? "text-amber-200" : ""}`}>{row.points}</span>,
      align: "end",
    },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {drivers.length > 0 ? (
        <Panel title={t("driverStandings")}>
          <DataTable columns={driverColumns} rows={drivers} rowKey={(row) => row.driver.id} minWidth="22rem" />
        </Panel>
      ) : null}
      {constructors.length > 0 ? (
        <Panel title={t("constructorStandings")}>
          <DataTable columns={constructorColumns} rows={constructors} rowKey={(row) => row.team.id} minWidth="22rem" />
        </Panel>
      ) : null}
    </div>
  );
}

function SessionPanels({ sessions, year, t }: { sessions: PracticeSession[]; year: number; t: Translator }) {
  return (
    <>
      {sessions.map((session) => (
        <Panel key={session.kind} title={t(`session.${session.kind}`)}>
          <TimedTable rows={session.rows} year={year} t={t} />
        </Panel>
      ))}
    </>
  );
}

type RaceTabContentProps = { race: RaceWeekend; tab: RaceTabId; lapData?: RaceLapData | null };

export function RaceTabContent({ race, tab, lapData }: RaceTabContentProps) {
  const t = useTranslations("Race");
  const { year } = race;
  const panelProps = { id: `race-${tab}-panel`, role: "tabpanel", labelledBy: `race-${tab}-tab` };
  const divProps = { id: panelProps.id, role: panelProps.role, "aria-labelledby": panelProps.labelledBy };

  switch (tab) {
    case "sprint":
      return (
        <Panel {...panelProps} kicker={year} title={t("session.SPRINT_RACE")}>
          <ResultsTable rows={race.sprint} year={year} t={t} />
        </Panel>
      );
    case "qualifying":
      return (
        <div {...divProps} className="grid gap-6">
          {race.qualifying.length > 0 ? (
            <Panel kicker={year} title={t("session.QUALIFYING")}>
              <QualifyingTable rows={race.qualifying} year={year} t={t} />
            </Panel>
          ) : null}
          <SessionPanels sessions={race.extraQualifying} year={year} t={t} />
        </div>
      );
    case "grid":
      return (
        <div {...divProps} className="grid gap-6">
          {race.startingGrid.length > 0 ? (
            <Panel kicker={year} title={t("startingGrid")}>
              <GridTable rows={race.startingGrid} year={year} t={t} />
            </Panel>
          ) : null}
          {race.sprintGrid.length > 0 ? (
            <Panel kicker={year} title={t("sprintGrid")}>
              <GridTable rows={race.sprintGrid} year={year} t={t} />
            </Panel>
          ) : null}
        </div>
      );
    case "practice":
      return (
        <div {...divProps} className="grid gap-6">
          <SessionPanels sessions={race.practice} year={year} t={t} />
        </div>
      );
    case "pitstops":
      return (
        <Panel {...panelProps} kicker={year} title={t("tabPitstops")}>
          <PitStopsTable rows={race.pitStops} year={year} t={t} />
        </Panel>
      );
    case "fastest":
      return (
        <div {...divProps} className="grid gap-6">
          <Panel kicker={year} title={t("tabFastest")}>
            <FastestLapsTable rows={race.fastestLaps} year={year} t={t} />
          </Panel>
          {race.driverOfTheDay.length > 0 ? (
            <Panel kicker={year} title={t("driverOfTheDay")}>
              <DriverOfTheDayTable rows={race.driverOfTheDay} year={year} t={t} />
            </Panel>
          ) : null}
        </div>
      );
    case "laps":
      return (
        <Panel {...panelProps} kicker={year} title={t("tabLaps")}>
          {lapData ? <RaceLapCharts data={lapData} /> : <p className="text-sm text-white/70">{t("noResults")}</p>}
        </Panel>
      );
    case "strategy":
      return (
        <Panel {...panelProps} kicker={year} title={t("strategyTitle")}>
          {lapData ? <RaceStrategy data={lapData} /> : <p className="text-sm text-white/70">{t("noResults")}</p>}
        </Panel>
      );
    case "standings":
      return (
        <div {...divProps}>
          <StandingsTables drivers={race.driverStandings} constructors={race.constructorStandings} year={year} t={t} />
        </div>
      );
    case "results":
    default:
      return (
        <Panel {...panelProps} kicker={year} title={t("session.RACE")}>
          <ResultsTable rows={race.results} year={year} t={t} />
        </Panel>
      );
  }
}
