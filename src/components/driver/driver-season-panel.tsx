import { useTranslations } from "next-intl";
import { CountryFlag } from "@/components/chrome/country-flag";
import { TeamLogo } from "@/components/grid/team-logo";
import { TeamNameLink } from "@/components/grid/team-name-link";
import type { DriverSeasonView } from "@/lib/driver/types";

type DriverSeasonPanelProps = {
  view: DriverSeasonView;
};

export function DriverSeasonPanel({ view }: DriverSeasonPanelProps) {
  const t = useTranslations("Common");
  const driverText = useTranslations("Driver");
  const { standing, totals, teams } = view;

  return (
    <section
      id="driver-season-panel"
      className="rounded-2xl border border-line bg-ink-2 p-4 md:p-5"
      role="tabpanel"
      aria-labelledby="driver-season-tab"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <span className="text-[10px] text-signal-ink font-semibold">
            {t("seasonLabel", { year: view.year })}
          </span>
          <h2 className="t-title text-xl text-fg-1">{t("season")}</h2>
        </div>
        {standing ? (
          <div className="text-end">
            <p className="text-xs font-medium text-fg-2">{t("standing")}</p>
            <p className="t-title text-2xl text-fg-1">
              <span dir="ltr">{t("position", { position: standing.position })}</span>
              {standing.championshipWon ? (
                <span className="ms-2 text-sm text-signal-ink">{t("champion")}</span>
              ) : null}
            </p>
            <p className="text-sm text-fg-2">{t("pointsValue", { points: standing.points })}</p>
          </div>
        ) : (
          <p className="text-sm text-fg-3">{t("noStanding")}</p>
        )}
      </div>

      {totals ? (
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: t("wins"), value: totals.wins },
            { label: t("podiums"), value: totals.podiums },
            { label: t("poles"), value: totals.polePositions },
            { label: t("points"), value: totals.points },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line bg-ink-3 px-3 py-2">
              <p className="text-xs font-medium text-fg-2">{stat.label}</p>
              <p dir="ltr" className="text-lg text-fg-1 font-semibold">{stat.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div>
        <h3 className="mb-3 text-xs font-medium text-fg-2">{t("teams")}</h3>
        {teams.length > 0 ? (
          <ul className="grid gap-2">
            {teams.map((stint) => (
              <li
                key={stint.team.id}
                className="flex items-center gap-3 rounded-xl border border-line bg-[linear-gradient(105deg,rgba(28,28,31,0.94),rgba(20,20,22,0.94))] px-4 py-3"
              >
                <TeamLogo team={stint.team} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold text-fg-1">
                    <CountryFlag alpha2={stint.team.countryAlpha2} name={stint.team.countryName} />
                    <TeamNameLink team={stint.team} year={view.year} className="text-fg-1 no-underline hover:text-signal-ink" />
                  </p>
                  <p className="text-xs text-fg-3">
                    <span lang={stint.roundsText || stint.rounds ? "en" : undefined} dir="ltr">
                      {stint.roundsText ?? stint.rounds ?? t("fullSeason")}
                    </span>
                    {stint.testDriver ? t("testDriver") : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-3">{driverText("noEntrant")}</p>
        )}
      </div>
    </section>
  );
}
