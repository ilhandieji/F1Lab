import { useTranslations } from "next-intl";
import { DriverCell, TeamCell } from "@/components/archive/entity-cells";
import { Panel } from "@/components/archive/panel";
import { Link } from "@/i18n/navigation";
import { raceHref } from "@/lib/race/routes";
import {
  CONSTRUCTOR_RECORD_KEYS,
  DRIVER_RECORD_KEYS,
  type AllTimeRecords,
  type LeaderEntry,
  type WinnerRecord,
} from "@/lib/records/records";

function LeaderBoard<T>({
  title,
  entries,
  render,
}: {
  title: string;
  entries: LeaderEntry<T>[];
  render: (entity: T) => React.ReactNode;
}) {
  return (
    <Panel title={title}>
      <ol className="grid gap-1.5">
        {entries.map((entry, index) => (
          <li key={index} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-5 text-end text-xs tabular-nums text-fg-3 font-semibold">{index + 1}</span>
              {render(entry.entity)}
            </span>
            <span className="tabular-nums text-fg-1 font-semibold">{entry.value}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function WinnerBoard({
  title,
  entries,
  formatValue,
}: {
  title: string;
  entries: WinnerRecord[];
  formatValue: (entry: WinnerRecord) => string;
}) {
  return (
    <Panel title={title}>
      <ol className="grid gap-2">
        {entries.map((entry, index) => (
          <li key={`${entry.year}-${entry.round}`} className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2 text-sm">
            <span className="text-end text-xs tabular-nums text-fg-3 font-semibold">{index + 1}</span>
            <span className="min-w-0">
              <DriverCell driver={entry.driver} season={entry.year} />
              <Link
                href={raceHref(entry.year, entry.round)}
                lang="en"
                className="block truncate text-xs text-fg-3 hover:text-signal-ink"
              >
                {entry.grandPrixName} {entry.year} · {entry.team.name}
              </Link>
            </span>
            <span className="tabular-nums text-fg-1 font-semibold">{formatValue(entry)}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function RecordsView({ records }: { records: AllTimeRecords }) {
  const t = useTranslations("Records");
  const age = (entry: WinnerRecord) => (entry.age ? t("age", entry.age) : "—");

  return (
    <>


      <h2 className="mt-12 mb-4 first:mt-0 text-sm text-fg-2 font-semibold">{t("drivers")}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {DRIVER_RECORD_KEYS.map((key) => (
          <LeaderBoard
            key={key}
            title={t(`driver.${key}`)}
            entries={records.drivers[key]}
            render={(driver) => <DriverCell driver={driver} />}
          />
        ))}
      </div>

      <h2 className="mt-12 mb-4 first:mt-0 text-sm text-fg-2 font-semibold">{t("winners")}</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <WinnerBoard title={t("youngestWinners")} entries={records.youngestWinners} formatValue={age} />
        <WinnerBoard title={t("oldestWinners")} entries={records.oldestWinners} formatValue={age} />
        <WinnerBoard
          title={t("furthestBack")}
          entries={records.furthestBackWinners}
          formatValue={(entry) => t("gridSlot", { grid: entry.value })}
        />
      </div>

      <h2 className="mt-12 mb-4 first:mt-0 text-sm text-fg-2 font-semibold">{t("constructors")}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CONSTRUCTOR_RECORD_KEYS.map((key) => (
          <LeaderBoard
            key={key}
            title={t(`constructor.${key}`)}
            entries={records.constructors[key]}
            render={(team) => <TeamCell team={team} />}
          />
        ))}
      </div>
    </>
  );
}
