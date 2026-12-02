import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ArchivePageShell } from "@/components/archive/archive-page-shell";
import { Panel } from "@/components/archive/panel";
import { SimpleNavbar } from "@/components/archive/simple-navbar";
import { Link } from "@/i18n/navigation";
import { PageHero } from "@/components/cinema/page-hero";
import { routing } from "@/i18n/routing";
import { getStill } from "@/lib/cinema/stills";
import { POINTS_PRESETS, type PresetId } from "@/lib/playground/points-engine";

type PointsPageProps = PageProps<"/[locale]/points">;

const ERAS: PresetId[] = ["1950", "1960", "1961", "1991", "2003", "2010", "2019", "2022", "2025"];
const NOTES = ["sharedDrives", "bestResults", "halfPoints", "doublePoints", "sprints", "fastestLap"] as const;

export async function generateMetadata({ params }: PointsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolved, namespace: "Points" });
  return { title: t("title"), description: t("intro") };
}

export default async function PointsPage({ params }: PointsPageProps) {
  const { locale } = await params;
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const [t, presets, nav, stills] = await Promise.all([
    getTranslations({ locale: resolved, namespace: "Points" }),
    getTranslations({ locale: resolved, namespace: "Playground" }),
    getTranslations({ locale: resolved, namespace: "Nav" }),
    getTranslations({ locale: resolved, namespace: "Stills" }),
  ]);
  const maxPositions = Math.max(...ERAS.map((id) => POINTS_PRESETS[id].race.length));

  return (
    <ArchivePageShell
      header={<SimpleNavbar crumbs={[{ label: nav("points") }]} />}
      hero={
        <PageHero
          still={getStill("era-1980")}
          alt={stills("era-1980")}
          slate="MP4/4 · 1988 · 15 / 16"
          title={t("title")}
          subtitle={t("intro")}
        />
      }
    >
      <Link
        href="/playground?tab=whatif"
        data-reveal
        className="inline-flex min-h-12 items-center rounded-[10px] bg-fg-1 px-5 text-sm font-medium text-ink-1 transition-colors duration-150 hover:bg-white"
      >
        {t("tryWhatIf")}
      </Link>

      <div className="mt-6">
        <Panel title={t("tableTitle")}>
          <div className="overflow-x-auto">
            <table dir="ltr" className="w-full min-w-[48rem] text-sm">
              <thead>
                <tr className="text-xs text-fg-2">
                  <th className="pb-2 pe-3 text-start">{t("era")}</th>
                  {Array.from({ length: maxPositions }, (_, i) => (
                    <th key={i} className="pb-2 pe-2 text-end">P{i + 1}</th>
                  ))}
                  <th className="pb-2 pe-2 text-end">{t("fastestLap")}</th>
                  <th className="pb-2 text-start">{t("sprint")}</th>
                </tr>
              </thead>
              <tbody>
                {ERAS.map((id) => {
                  const system = POINTS_PRESETS[id];
                  return (
                    <tr key={id} className="border-t border-line">
                      <th scope="row" className="py-2 pe-3 text-start font-medium text-fg-1">{presets(`preset.${id}`)}</th>
                      {Array.from({ length: maxPositions }, (_, i) => (
                        <td key={i} className="py-2 pe-2 text-end tabular-nums text-fg-1">{system.race[i] ?? ""}</td>
                      ))}
                      <td className="py-2 pe-2 text-end tabular-nums text-fg-1">
                        {system.fastestLap ? `${system.fastestLap}${system.fastestLapMaxPosition ? ` (≤P${system.fastestLapMaxPosition})` : ""}` : "—"}
                      </td>
                      <td className="py-2 tabular-nums text-fg-2">{system.sprint.length ? system.sprint.join("-") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title={t("notesTitle")}>
          <ul className="grid gap-3 text-sm leading-6 text-fg-2 md:grid-cols-2">
            {NOTES.map((note) => (
              <li key={note} className="rounded-xl border border-line bg-ink-0/50 p-3">
                <h3 className="font-medium text-fg-1">{t(`notes.${note}.title`)}</h3>
                <p className="mt-1">{t(`notes.${note}.body`)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </ArchivePageShell>
  );
}
