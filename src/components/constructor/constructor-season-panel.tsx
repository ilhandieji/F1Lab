import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { CountryFlag } from "@/components/chrome/country-flag";
import { GrandPrixName } from "@/components/chrome/grand-prix-name";
import { raceHref } from "@/lib/race/routes";
import { engineHref } from "@/lib/manufacturer/routes";
import { SectionHeading } from "@/components/archive/section-heading";
import { StatStrip } from "@/components/archive/stat-strip";
import { TeamLogo } from "@/components/grid/team-logo";
import { DriverAvatar } from "@/components/driver/driver-avatar";
import { driverHref } from "@/lib/driver/routes";
import type { ConstructorSeasonView } from "@/lib/constructor/types";

type ConstructorSeasonPanelProps = {
  view: ConstructorSeasonView;
};

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div data-reveal className="mt-12">
      <h3 className="t-kicker mb-3">{title}</h3>
      {children}
    </div>
  );
}

export function ConstructorSeasonPanel({ view }: ConstructorSeasonPanelProps) {
  const t = useTranslations("Common");
  const teamText = useTranslations("Constructor");
  const { standing, totals, entrantRegistrations, lineup, chassis, engines, tyres, championshipProgression } =
    view;

  return (
    <section id="constructor-season-panel" role="tabpanel" aria-labelledby="constructor-season-tab">
      <SectionHeading
        index={3}
        kicker={t("seasonLabel", { year: view.year })}
        title={teamText("entryList")}
        aside={
          standing ? (
            <div data-reveal className="flex items-end gap-5 text-end">
              <TeamLogo team={view.team} size="featured" />
              <div>
                <p className="t-kicker">{t("standing")}</p>
                <p className="t-display mt-1 text-5xl text-fg-1 md:text-6xl">
                  <span dir="ltr">{t("position", { position: standing.position })}</span>
                </p>
                <p className="mt-1 text-sm text-fg-2">
                  {t("pointsValue", { points: standing.points })} · <span lang="en">{standing.engineManufacturerName}</span>
                  {standing.championshipWon ? <span className="ms-2 text-signal-ink">{t("champion")}</span> : null}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-fg-3">{t("noStanding")}</p>
          )
        }
      />

      {totals ? (
        <div className="mb-4">
          <StatStrip
            size="md"
            columns={8}
            items={[
              { key: "wins", label: t("wins"), value: totals.wins },
              { key: "podiums", label: t("podiums"), value: totals.podiums },
              { key: "poles", label: t("poles"), value: totals.polePositions },
              { key: "points", label: t("points"), value: totals.points },
              { key: "oneTwos", label: teamText("oneTwoShort"), value: totals.oneTwoFinishes },
              { key: "fastestLaps", label: t("fastestLaps"), value: totals.fastestLaps },
              { key: "sprintWins", label: teamText("sprintWins"), value: totals.sprintRaceWins },
              {
                key: "best",
                label: teamText("bestResult"),
                value: totals.bestRaceResult ? t("position", { position: totals.bestRaceResult }) : null,
              },
            ]}
          />
        </div>
      ) : null}

      <DetailSection title={teamText("entrants")}>
        {entrantRegistrations.length > 0 ? (
          <ul className="grid border-t border-line">
            {entrantRegistrations.map((entry) => (
              <li
                key={`${entry.entrantId}-${entry.engineManufacturerId}`}
                className="border-b border-line px-2 py-3 text-sm"
              >
                <p lang="en" className="text-fg-1">{entry.entrantName}</p>
                <p className="mt-1 text-fg-3">
                  <span lang="en">{entry.entrantCountry}</span> ·{" "}
                  <Link
                    href={engineHref(entry.engineManufacturerId)}
                    className="underline decoration-line-strong underline-offset-2 hover:text-signal-ink"
                  >
                    {t("engineLabel", { name: entry.engineManufacturerName })}
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-3">{teamText("noEntrants")}</p>
        )}
      </DetailSection>

      <DetailSection title={t("drivers")}>
        {lineup.length > 0 ? (
          <ul className="grid border-t border-line">
            {lineup.map((driver) => (
              <li
                key={`${driver.driverId}-${driver.entrantName}-${driver.engineManufacturerName}`}
                className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-line px-2 py-3 transition-colors duration-150 hover:bg-ink-2"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <DriverAvatar
                    photoUrl={driver.portraitUrl}
                    fullName={driver.driverName}
                    variant="row"
                  />
                  <CountryFlag alpha2={driver.nationalityAlpha2} name={driver.nationalityName} />
                  <Link
                    href={driverHref(driver.driverId, view.year)}
                    className="truncate font-semibold text-fg-1 underline decoration-line-strong underline-offset-2 hover:text-signal-ink"
                  >
                    {driver.driverName}
                  </Link>
                </span>
                <div className="text-end text-xs text-fg-3">
                  <p>{driver.entrantName}</p>
                  <p>
                    <span lang={driver.roundsText || driver.rounds ? "en" : undefined} dir="ltr">
                      {driver.roundsText ?? driver.rounds ?? t("fullSeason")}
                    </span>
                    {driver.testDriver ? t("testShort") : ""} · <span lang="en">{driver.engineManufacturerName}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-3">{teamText("noDrivers")}</p>
        )}
      </DetailSection>

      <DetailSection title={teamText("chassis")}>
        {chassis.length > 0 ? (
          <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-8">
            {chassis.map((entry, index) => (
              <li
                key={`${entry.chassisFullName}-${index}`}
                className="border-b border-line px-2 py-3 text-sm"
              >
                <p lang="en" className="text-fg-1">{entry.chassisFullName}</p>
                <p className="mt-1 text-fg-3">
                  {entry.entrantName} · {entry.engineManufacturerName}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-3">{teamText("noChassis")}</p>
        )}
      </DetailSection>

      <DetailSection title={teamText("engines")}>
        {engines.length > 0 ? (
          <ul className="grid border-t border-line">
            {engines.map((entry, index) => (
              <li
                key={`${entry.engineFullName}-${index}`}
                className="border-b border-line px-2 py-3 text-sm"
              >
                <p lang="en" className="text-fg-1">{entry.engineFullName}</p>
                <p className="mt-1 text-fg-3">
                  {entry.engineManufacturerName} · {entry.entrantName}
                </p>
                {(entry.capacity ?? entry.configuration ?? entry.aspiration) ? (
                  <p className="mt-1 text-xs text-fg-3">
                    {[entry.capacity ? `${entry.capacity}L` : null, entry.configuration, entry.aspiration]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-3">{teamText("noEngines")}</p>
        )}
      </DetailSection>

      <DetailSection title={t("tyres")}>
        {tyres.length > 0 ? (
          <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-8">
            {tyres.map((entry, index) => (
              <li
                key={`${entry.tyreManufacturerName}-${index}`}
                className="border-b border-line px-2 py-3 text-sm text-fg-1"
              >
                {entry.tyreManufacturerName}
                <span className="text-fg-3"> · {entry.entrantName}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-3">{teamText("noTyres")}</p>
        )}
      </DetailSection>

      {championshipProgression.length > 0 ? (
        <DetailSection title={teamText("progression")}>
          <div className="overflow-x-auto">
            <table dir="ltr" className="w-full min-w-[28rem] border-collapse text-start text-sm">
              <thead>
                <tr className="text-xs font-medium text-fg-2">
                  <th className="pb-2 pe-2">{t("round")}</th>
                  <th className="pb-2 pe-2">{t("grandPrix")}</th>
                  <th className="pb-2 pe-2">{t("pos")}</th>
                  <th className="pb-2 pe-2">{t("engine")}</th>
                  <th className="pb-2 text-end">{t("pts")}</th>
                </tr>
              </thead>
              <tbody>
                {championshipProgression.map((row) => (
                  <tr key={row.round} className="border-t border-line">
                    <td className="py-2 pe-2 text-fg-2 font-semibold">{row.round}</td>
                    <td className="max-w-[14rem] py-2 pe-2 text-fg-1">
                      <GrandPrixName
                        name={row.grandPrixName}
                        href={raceHref(view.year, row.round)}
                        countryAlpha2={row.countryAlpha2}
                        countryName={row.countryName}
                      />
                    </td>
                    <td className="py-2 pe-2 font-semibold text-fg-1">{row.position}</td>
                    <td className="py-2 pe-2 text-fg-2">{row.engineManufacturerName}</td>
                    <td className="py-2 text-end tabular-nums text-fg-1">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DetailSection>
      ) : null}
    </section>
  );
}
