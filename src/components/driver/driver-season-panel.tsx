import { useTranslations } from "next-intl";
import { CountryFlag } from "@/components/entity/country-flag";
import { listRowClass } from "@/components/ui/list-row";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatStrip } from "@/components/ui/stat-strip";
import { TeamLogo } from "@/components/entity/team-logo";
import { TeamNameLink } from "@/components/entity/team-name-link";
import type { DriverSeasonView } from "@/lib/driver/types";

type DriverSeasonPanelProps = {
  view: DriverSeasonView;
};

export function DriverSeasonPanel({ view }: DriverSeasonPanelProps) {
  const t = useTranslations("Common");
  const driverText = useTranslations("Driver");
  const { standing, totals, teams } = view;

  return (
    <section id="driver-season-panel" role="tabpanel" aria-labelledby="driver-season-tab">
      <SectionHeading
        index={3}
        kicker={t("seasonLabel", { year: view.year })}
        title={t("season")}
        aside={
          standing ? (
            <div data-reveal className="text-end">
              <p className="t-kicker">{t("standing")}</p>
              <p className="t-display mt-1 text-5xl text-fg-1 md:text-6xl">
                <span dir="ltr">{t("position", { position: standing.position })}</span>
              </p>
              <p className="mt-1 text-sm text-fg-2">
                {t("pointsValue", { points: standing.points })}
                {standing.championshipWon ? <span className="ms-2 text-signal-ink">{t("champion")}</span> : null}
              </p>
            </div>
          ) : (
            <p className="text-sm text-fg-3">{t("noStanding")}</p>
          )
        }
      />

      {totals ? (
        <div className="mb-12">
          <StatStrip
            size="md"
            items={[
              { key: "wins", label: t("wins"), value: totals.wins },
              { key: "podiums", label: t("podiums"), value: totals.podiums },
              { key: "poles", label: t("poles"), value: totals.polePositions },
              { key: "points", label: t("points"), value: totals.points },
            ]}
          />
        </div>
      ) : null}

      <h3 className="t-kicker mb-3">{t("teams")}</h3>
      {teams.length > 0 ? (
        <ul className="grid border-t border-line">
          {teams.map((stint, index) => (
            // A driver can be entered for the same team by two entrants (Fangio, Maserati 1958).
            <li key={`${stint.team.id}-${index}`} className={listRowClass}>
              <TeamLogo team={stint.team} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-fg-1">
                  <CountryFlag alpha2={stint.team.countryAlpha2} name={stint.team.countryName} />
                  <TeamNameLink team={stint.team} year={view.year} className="text-lg text-fg-1 hover:text-signal-ink" />
                </p>
                <p className="t-kicker mt-0.5">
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
    </section>
  );
}
