import { useTranslations } from "next-intl";
import { SectionHeading } from "@/components/ui/section-heading";
import { CountryFlag } from "@/components/entity/country-flag";
import { focusRing } from "@/components/ui/focus";
import { DriverAvatar } from "@/components/driver/driver-avatar";
import { Link } from "@/i18n/navigation";
import { driverHref } from "@/lib/driver/routes";
import type { GridDriver } from "@/lib/grid/types";
import { TeamLogo } from "@/components/entity/team-logo";

type DriverGridProps = {
  year: number;
  drivers: GridDriver[];
};

const PODIUM = 3;

/** Drivers' standings: the top three as a podium, the rest as rows with a points bar against the leader. */
export function DriverGrid({ year, drivers }: DriverGridProps) {
  const t = useTranslations("Grid");
  const common = useTranslations("Common");
  const leaderPoints = Math.max(1, ...drivers.map((d) => d.points));
  const hasPoints = drivers.some((d) => d.points > 0);
  const podium = hasPoints ? drivers.slice(0, PODIUM) : [];
  const rest = hasPoints ? drivers.slice(PODIUM) : drivers;

  return (
    <section id="grid-drivers-panel" role="tabpanel" aria-labelledby="grid-drivers-tab">
      <SectionHeading
        index={1}
        kicker={t("wdc")}
        title={t("driversStandings")}
        aside={<p className="max-w-sm text-sm text-fg-2">{t("pointsOrder")}</p>}
      />

      {drivers.length === 0 ? (
        <p className="text-sm leading-6 text-fg-2">{t("noStandings", { year })}</p>
      ) : (
        <>
          {podium.length > 0 ? (
            <ol className="mb-12 grid max-w-4xl grid-cols-3 gap-3 md:gap-8" aria-label={t("podiumLabel", { year })}>
              {podium.map((driver, index) => (
                <li
                  key={driver.id}
                  data-reveal
                  style={{ ["--reveal-delay" as string]: `${index * 90}ms` }}
                  className={index === 0 ? "" : "md:pt-10"}
                >
                  <Link href={driverHref(driver.id, year)} className={`group block ${focusRing}`}>
                    <div className="relative">
                      <DriverAvatar
                        photoUrl={driver.portraitUrl}
                        fullName={`${driver.firstName} ${driver.lastName}`}
                        variant="card"
                        zoomable={false}
                        className="transition-transform duration-500 group-hover:scale-[1.015]"
                      />
                      <span
                        dir="ltr"
                        className="t-display absolute -bottom-3 start-2 text-6xl leading-none text-fg-1 drop-shadow-[0_2px_12px_rgb(0_0_0/0.6)] md:text-8xl"
                      >
                        {driver.position}
                      </span>
                    </div>
                    <div className="mt-5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p lang="en" className="t-title truncate text-xl text-fg-1 md:text-3xl">{driver.lastName}</p>
                        <p lang="en" className="mt-1 flex items-center gap-2 truncate text-xs text-fg-2 md:text-sm">
                          <TeamLogo team={driver.team} size="tiny" zoomable={false} />
                          <span className="truncate">{driver.team.name}</span>
                        </p>
                      </div>
                      <p className="shrink-0 text-end">
                        <span dir="ltr" className="t-display figure block text-2xl text-fg-1 md:text-4xl">{driver.points}</span>
                        <span className="t-kicker">{common("pts")}</span>
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          ) : null}

          <ol className="grid border-t border-line" start={podium.length + 1} aria-label={t("driverGrid", { year })}>
            {rest.map((driver) => (
              <li
                key={driver.id}
                className="grid min-h-16 grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-line px-1 transition-colors duration-150 hover:bg-ink-2 md:grid-cols-[3rem_minmax(0,1fr)_minmax(8rem,16rem)_auto] md:px-2"
              >
                <span dir="ltr" className="t-slate text-center text-fg-2">{driver.position}</span>
                <div className="flex min-w-0 items-center gap-3 py-2">
                  <DriverAvatar
                    photoUrl={driver.portraitUrl}
                    fullName={`${driver.firstName} ${driver.lastName}`}
                    variant="row"
                  />
                  <Link href={driverHref(driver.id, year)} className={`min-w-0 flex-1 ${focusRing}`}>
                    <span lang="en" className="block truncate text-base text-fg-1">
                      {driver.firstName} <span className="font-medium">{driver.lastName}</span>
                    </span>
                    <span lang="en" className="mt-0.5 flex items-center gap-2 truncate text-xs text-fg-3">
                      <TeamLogo team={driver.team} size="tiny" zoomable={false} />
                      <span className="truncate">{driver.team.name}</span>
                      <CountryFlag alpha2={driver.nationalityAlpha2} name={driver.nationalityName} />
                    </span>
                  </Link>
                </div>
                <div aria-hidden="true" className="hidden h-1 overflow-hidden rounded-full bg-ink-3 md:block">
                  <span
                    className="block h-full rounded-full bg-fg-3"
                    style={{ width: `${Math.max(2, (driver.points / leaderPoints) * 100)}%` }}
                  />
                </div>
                <p className="flex items-baseline gap-1 pe-1 text-end">
                  <span dir="ltr" className="figure text-lg text-fg-1">{driver.points}</span>
                  <span className="text-[11px] text-fg-3">{common("pts")}</span>
                </p>
              </li>
            ))}
          </ol>
          <p className="t-kicker mt-4 flex justify-between gap-2">
            <span dir="ltr">{t("driverCount", { count: drivers.length })}</span>
            <span>{year}</span>
          </p>
        </>
      )}
    </section>
  );
}
