import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/chrome/country-flag";
import { GrandPrixName } from "@/components/chrome/grand-prix-name";
import { raceHref } from "@/lib/race/routes";
import { ResultMarks } from "@/components/chrome/result-marks";
import { DriverAvatar } from "@/components/driver/driver-avatar";
import { driverHref } from "@/lib/driver/routes";
import type { ConstructorSeasonView } from "@/lib/constructor/types";

type ConstructorRaceLogProps = {
  view: ConstructorSeasonView;
};

export function ConstructorRaceLog({ view }: ConstructorRaceLogProps) {
  const t = useTranslations("Common");
  const { races } = view;

  return (
    <section
      id="constructor-races-panel"
      className="rounded-2xl border border-line bg-ink-2 p-4 md:p-5"
      role="tabpanel"
      aria-labelledby="constructor-races-tab"
    >
      <div className="mb-4 border-b border-line pb-3">
        <span className="text-[10px] text-signal-ink font-semibold">
          {view.year}
        </span>
        <h2 className="t-title text-xl text-fg-1">{t("results")}</h2>
      </div>

      {races.length === 0 ? (
        <p className="text-sm text-fg-3">{t("noRaceResults")}</p>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table dir="ltr" className="w-full min-w-[40rem] border-collapse text-start text-sm">
              <thead>
                <tr className="text-xs font-medium text-fg-2">
                  <th className="pb-2 pe-2">{t("round")}</th>
                  <th className="pb-2 pe-2">{t("grandPrix")}</th>
                  <th className="pb-2 pe-2">{t("driver")}</th>
                  <th className="pb-2 pe-2">{t("gridCol")}</th>
                  <th className="pb-2 pe-2">{t("finish")}</th>
                  <th className="pb-2 pe-2">{t("tyres")}</th>
                  <th className="pb-2 text-end">{t("pts")}</th>
                </tr>
              </thead>
              <tbody>
                {races.map((race, index) => (
                  <tr key={`${race.round}-${race.driverId}-${index}`} className="border-t border-line">
                    <td className="py-3 pe-2 text-fg-2 font-semibold">{race.round}</td>
                    <td className="max-w-[12rem] py-3 pe-2 font-medium text-fg-1">
                      <GrandPrixName
                        name={race.grandPrixName}
                        href={raceHref(view.year, race.round)}
                        countryAlpha2={race.countryAlpha2}
                        countryName={race.countryName}
                      />
                    </td>
                    <td className="py-3 pe-2">
                      <span className="flex items-center gap-2">
                        <DriverAvatar
                          photoUrl={race.portraitUrl}
                          fullName={race.driverName}
                          variant="row"
                        />
                        <CountryFlag alpha2={race.nationalityAlpha2} name={race.nationalityName} />
                        <Link
                          href={driverHref(race.driverId, view.year)}
                          className="text-fg-1 underline decoration-white/20 underline-offset-2 hover:text-signal-ink"
                        >
                          {race.driverName}
                        </Link>
                      </span>
                    </td>
                    <td className="py-3 pe-2 text-fg-2">{race.gridPosition ?? "—"}</td>
                    <td className="py-3 pe-2">
                      <span className={race.retired ? "text-amber-200" : "font-semibold text-fg-1"}>
                        {race.finishPosition}
                      </span>
                      <ResultMarks pole={race.pole} fastestLap={race.fastestLap} />
                      {race.retirementReason ? (
                        <span lang="en" dir="ltr" className="mt-0.5 block text-xs text-fg-2">{race.retirementReason}</span>
                      ) : null}
                    </td>
                    <td className="py-3 pe-2 text-fg-2">{race.tyreManufacturerName}</td>
                    <td className="py-3 text-end tabular-nums text-fg-1 font-semibold">{race.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid gap-3 md:hidden">
            {races.map((race, index) => (
              <li
                key={`mobile-${race.round}-${race.driverId}-${index}`}
                className="rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(28,28,31,0.95),rgba(16,16,18,0.98))] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] text-signal-ink font-semibold">
                      R{race.round}
                    </p>
                    <p className="mt-1 font-semibold text-fg-1">
                      <GrandPrixName
                        name={race.grandPrixName}
                        href={raceHref(view.year, race.round)}
                        countryAlpha2={race.countryAlpha2}
                        countryName={race.countryName}
                      />
                    </p>
                  </div>
                  <p dir="ltr" className="t-title text-xl text-fg-1">{t("pointsValue", { points: race.points })}</p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <DriverAvatar
                    photoUrl={race.portraitUrl}
                    fullName={race.driverName}
                    variant="row"
                  />
                  <CountryFlag alpha2={race.nationalityAlpha2} name={race.nationalityName} />
                  <Link
                    href={driverHref(race.driverId, view.year)}
                    className="text-sm font-medium text-fg-1 underline decoration-white/20 underline-offset-2"
                  >
                    {race.driverName}
                  </Link>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-fg-2">
                  <div>
                    <dt className="text-fg-2">{t("gridCol")}</dt>
                    <dd className="mt-0.5 font-semibold text-fg-1">{race.gridPosition ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-fg-2">{t("finish")}</dt>
                    <dd className="mt-0.5 font-semibold text-fg-1">
                      {race.finishPosition}
                      <ResultMarks pole={race.pole} fastestLap={race.fastestLap} />
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-fg-2">{t("tyresEngine")}</dt>
                    <dd className="mt-0.5">
                      {race.tyreManufacturerName} · {race.engineManufacturerName}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
