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
              <span className="w-5 text-end text-xs font-black tabular-nums text-white/45">{index + 1}</span>
              {render(entry.entity)}
            </span>
            <span className="font-black tabular-nums text-white">{entry.value}</span>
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
            <span className="text-end text-xs font-black tabular-nums text-white/45">{index + 1}</span>
            <span className="min-w-0">
              <DriverCell driver={entry.driver} season={entry.year} />
              <Link
                href={raceHref(entry.year, entry.round)}
                lang="en"
                className="block truncate text-xs text-white/55 hover:text-red-300"
              >
                {entry.grandPrixName} {entry.year} · {entry.team.name}
              </Link>
            </span>
            <span className="font-black tabular-nums text-white">{formatValue(entry)}</span>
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
      <section className="rounded-3xl border border-white/10 bg-white/3 p-5 md:p-8">
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-red-400">{t("kicker")}</span>
        <h1 className="mt-1 text-4xl font-black uppercase tracking-[-0.06em] text-white md:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/65">{t("intro")}</p>
      </section>

      <h2 className="mt-8 mb-3 text-sm font-black uppercase tracking-[0.18em] text-white/70">{t("drivers")}</h2>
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

      <h2 className="mt-8 mb-3 text-sm font-black uppercase tracking-[0.18em] text-white/70">{t("winners")}</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <WinnerBoard title={t("youngestWinners")} entries={records.youngestWinners} formatValue={age} />
        <WinnerBoard title={t("oldestWinners")} entries={records.oldestWinners} formatValue={age} />
        <WinnerBoard
          title={t("furthestBack")}
          entries={records.furthestBackWinners}
          formatValue={(entry) => t("gridSlot", { grid: entry.value })}
        />
      </div>

      <h2 className="mt-8 mb-3 text-sm font-black uppercase tracking-[0.18em] text-white/70">{t("constructors")}</h2>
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
