import { useTranslations } from "next-intl";
import { DataTable, type DataColumn } from "@/components/archive/data-table";
import { DriverCell, Mono, TeamCell } from "@/components/archive/entity-cells";
import { Panel } from "@/components/archive/panel";
import { GrandPrixName } from "@/components/chrome/grand-prix-name";
import type { CircuitLayout, CircuitLeader, CircuitProfile, CircuitRaceRow } from "@/lib/circuit/types";
import type { TeamInfo } from "@/lib/grid/types";
import { raceHref } from "@/lib/race/routes";
import type { RaceDriverRef } from "@/lib/race/types";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <dt className="t-kicker">{label}</dt>
      <dd className="mt-1 text-sm text-fg-1">{children}</dd>
    </div>
  );
}

function osmUrl(lat: number, lon: number) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
}

function LeaderList<T>({
  title,
  leaders,
  render,
}: {
  title: string;
  leaders: CircuitLeader<T>[];
  render: (entity: T) => React.ReactNode;
}) {
  if (leaders.length === 0) return null;
  return (
    <Panel title={title}>
      <ol className="grid gap-2">
        {leaders.map((leader, index) => (
          <li key={index} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-4 text-xs text-fg-3 font-semibold">{index + 1}</span>
              {render(leader.entity)}
            </span>
            <span className="tabular-nums text-fg-1 font-semibold">{leader.count}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function CircuitDetail({ circuit, map }: { circuit: CircuitProfile; map?: React.ReactNode }) {
  const t = useTranslations("Circuit");
  const race = useTranslations("Race");

  const layoutColumns: DataColumn<CircuitLayout>[] = [
    { key: "id", header: t("layout"), cell: (row) => <span lang="en" className="text-fg-1">{row.id}</span> },
    { key: "length", header: t("length"), cell: (row) => <Mono>{race("distanceValue", { km: row.length })}</Mono>, align: "end" },
    { key: "turns", header: t("turns"), cell: (row) => <Mono>{row.turns}</Mono>, align: "end" },
    {
      key: "years",
      header: t("usedIn"),
      cell: (row) => <span className="text-xs tabular-nums text-fg-2">{row.years.join(", ") || "—"}</span>,
    },
  ];

  const raceColumns: DataColumn<CircuitRaceRow>[] = [
    { key: "year", header: t("year"), cell: (row) => <span className="tabular-nums font-semibold">{row.year}</span>, className: "w-14" },
    {
      key: "gp",
      header: race("colGrandPrix"),
      cell: (row) => (
        <GrandPrixName name={row.grandPrixName} countryAlpha2={null} href={raceHref(row.year, row.round)} />
      ),
    },
    {
      key: "winner",
      header: t("winner"),
      cell: (row) => (row.winner ? <DriverCell driver={row.winner} season={row.year} /> : <Mono>{null}</Mono>),
    },
    {
      key: "team",
      header: race("colTeam"),
      cell: (row) => (row.winnerTeam ? <TeamCell team={row.winnerTeam} season={row.year} /> : <Mono>{null}</Mono>),
    },
    {
      key: "pole",
      header: t("pole"),
      cell: (row) => (row.poleSitter ? <DriverCell driver={row.poleSitter} season={row.year} /> : <Mono>{null}</Mono>),
    },
    {
      key: "fl",
      header: t("fastestLap"),
      cell: (row) => (row.fastestLap ? <DriverCell driver={row.fastestLap} season={row.year} /> : <Mono>{null}</Mono>),
    },
  ];

  const renderDriver = (driver: RaceDriverRef) => <DriverCell driver={driver} />;
  const renderTeam = (team: TeamInfo) => <TeamCell team={team} />;

  return (
    <>
      <section data-reveal>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
          <Fact label={t("location")}>
            <span lang="en">{circuit.placeName}</span>
            <span lang="en" className="block text-xs font-normal text-fg-3">
              {circuit.countryName}
              {circuit.continentName ? ` · ${circuit.continentName}` : ""}
            </span>
          </Fact>
          <Fact label={t("type")}>
            {race(`circuitType.${circuit.type}` as "circuitType.RACE")}
            <span className="block text-xs font-normal text-fg-3">
              {race(`direction.${circuit.direction}` as "direction.CLOCKWISE")}
            </span>
          </Fact>
          <Fact label={t("length")}>{race("distanceValue", { km: circuit.length })}</Fact>
          <Fact label={t("turns")}>
            <span className="tabular-nums">{circuit.turns}</span>
          </Fact>
          <Fact label={t("racesHeldLabel")}>
            <span className="tabular-nums">{circuit.totalRacesHeld}</span>
            {circuit.firstYear ? (
              <span dir="ltr" className="block text-xs font-normal tabular-nums text-fg-3">
                {t("span", { from: circuit.firstYear, to: circuit.lastYear ?? circuit.firstYear })}
              </span>
            ) : null}
          </Fact>
          <Fact label={t("coordinates")}>
            <a
              href={osmUrl(circuit.latitude, circuit.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="tabular-nums underline decoration-line-strong underline-offset-2 hover:text-signal-ink"
              title={t("openMap")}
            >
              {circuit.latitude.toFixed(4)}, {circuit.longitude.toFixed(4)}
            </a>
          </Fact>
        </dl>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-4">
        {map ? <div className="lg:row-span-1">{map}</div> : null}
        <LeaderList title={t("mostWins")} leaders={circuit.topDriverWins} render={renderDriver} />
        <LeaderList title={t("mostPoles")} leaders={circuit.topDriverPoles} render={renderDriver} />
        <LeaderList title={t("mostTeamWins")} leaders={circuit.topTeamWins} render={renderTeam} />
      </div>

      {circuit.layouts.length > 0 ? (
        <div className="mt-6">
          <Panel title={t("layouts")}>
            <DataTable columns={layoutColumns} rows={circuit.layouts} rowKey={(row) => row.id} minWidth="32rem" />
          </Panel>
        </div>
      ) : null}

      <div className="mt-6">
        <Panel title={t("history")}>
          <DataTable
            columns={raceColumns}
            rows={circuit.races}
            rowKey={(row) => `${row.year}-${row.round}`}
            minWidth="60rem"
            emptyText={t("noRaces")}
          />
        </Panel>
      </div>
    </>
  );
}
