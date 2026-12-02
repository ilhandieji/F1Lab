import { useTranslations } from "next-intl";
import { CountryFlag } from "@/components/chrome/country-flag";
import { DataTable, type DataColumn } from "@/components/archive/data-table";
import { Mono, TeamCell } from "@/components/archive/entity-cells";
import { Panel } from "@/components/archive/panel";
import { Link } from "@/i18n/navigation";
import { seasonHref } from "@/lib/grid/seasons";
import type { ManufacturerProfile, ManufacturerSeason } from "@/lib/manufacturer/manufacturer";

export function ManufacturerView({ profile }: { profile: ManufacturerProfile }) {
  const t = useTranslations("Manufacturer");
  const common = useTranslations("Common");
  const { totals } = profile;
  const stats: Array<[string, number | null]> = [
    [common("titles"), totals.championshipWins],
    [common("wins"), totals.raceWins],
    [common("podiums"), totals.podiums],
    [common("poles"), totals.polePositions],
    [common("fastestLaps"), totals.fastestLaps],
    [t("starts"), totals.raceStarts],
    [common("points"), totals.points],
  ];

  const columns: DataColumn<ManufacturerSeason>[] = [
    {
      key: "year",
      header: common("season"),
      cell: (row) => (
        <Link href={seasonHref(row.year)} className="font-black tabular-nums hover:text-red-300">
          {row.year}
        </Link>
      ),
      className: "w-16",
    },
    ...(profile.kind === "engine"
      ? [{ key: "pos", header: common("standing"), cell: (row: ManufacturerSeason) => <Mono>{row.position}</Mono>, align: "end" as const }]
      : []),
    { key: "starts", header: t("starts"), cell: (row) => <Mono muted>{row.raceStarts}</Mono>, align: "end" },
    { key: "wins", header: common("wins"), cell: (row) => <Mono>{row.raceWins || null}</Mono>, align: "end" },
    { key: "podiums", header: common("podiums"), cell: (row) => <Mono muted>{row.podiums || null}</Mono>, align: "end" },
    { key: "poles", header: common("poles"), cell: (row) => <Mono muted>{row.polePositions || null}</Mono>, align: "end" },
    {
      key: "teams",
      header: common("teams"),
      cell: (row) => (
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {row.teams.map((team) => (
            <TeamCell key={team.id} team={team} season={row.year} />
          ))}
        </span>
      ),
    },
  ];

  return (
    <>
      <section className="rounded-3xl border border-white/10 bg-white/3 p-5 md:p-8">
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-red-400">
          {t(profile.kind === "engine" ? "engineKicker" : "tyreKicker")}
        </span>
        <h1 lang="en" className="mt-1 flex items-center gap-3 text-4xl font-black uppercase tracking-[-0.06em] text-white md:text-5xl">
          <CountryFlag alpha2={profile.countryAlpha2} name={profile.countryName} className="scale-150" />
          {profile.name}
        </h1>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {stats
            .filter(([, value]) => value !== null)
            .map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">{label}</dt>
                <dd className="mt-0.5 text-xl font-black tabular-nums text-white">{value}</dd>
              </div>
            ))}
        </dl>
      </section>
      <div className="mt-6">
        <Panel title={t("seasons")}>
          <DataTable columns={columns} rows={profile.seasons} rowKey={(row) => String(row.year)} minWidth="48rem" />
        </Panel>
      </div>
    </>
  );
}
