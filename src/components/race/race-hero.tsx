import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { circuitHref } from "@/lib/circuit/routes";
import type { RaceWeekend } from "@/lib/race/types";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <dt className="t-kicker">{label}</dt>
      <dd className="mt-1 text-sm text-fg-1">{children}</dd>
    </div>
  );
}

/** Hero copy under the race title: official name and title-decider marks. */
export function RaceHeroSubtitle({ race }: { race: RaceWeekend }) {
  const t = useTranslations("Race");
  return (
    <>
      <p lang="en">{race.officialName}</p>
      {race.driversChampionshipDecider || race.constructorsChampionshipDecider ? (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-1">
          {race.driversChampionshipDecider ? (
            <span className="inline-flex items-center gap-2"><span className="tally" aria-hidden="true" />{t("driversDecider")}</span>
          ) : null}
          {race.constructorsChampionshipDecider ? (
            <span className="inline-flex items-center gap-2"><span className="tally" aria-hidden="true" />{t("constructorsDecider")}</span>
          ) : null}
        </p>
      ) : null}
    </>
  );
}

export function RaceHero({ race }: { race: RaceWeekend }) {
  const t = useTranslations("Race");
  const { circuit } = race;

  return (
    <section aria-label={t("circuit")} data-reveal>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
        <Fact label={t("circuit")}>
          <Link
            href={circuitHref(circuit.id)}
            lang="en"
            className="underline decoration-line-strong underline-offset-2 hover:text-signal-ink"
          >
            {circuit.name}
          </Link>
          <span lang="en" className="block text-xs font-normal text-fg-3">
            {circuit.placeName}
          </span>
        </Fact>
        <Fact label={t("date")}>
          <span dir="ltr" className="tabular-nums">
            {race.date}
            {race.time ? ` · ${race.time} UTC` : ""}
          </span>
        </Fact>
        <Fact label={t("laps")}>
          <span className="tabular-nums">{race.laps}</span>
          {race.scheduledLaps && race.scheduledLaps !== race.laps ? (
            <span className="block text-xs font-normal text-fg-3">
              {t("scheduledLaps", { laps: race.scheduledLaps })}
            </span>
          ) : null}
        </Fact>
        <Fact label={t("distance")}>{t("distanceValue", { km: race.distance })}</Fact>
        <Fact label={t("lapLength")}>{t("distanceValue", { km: circuit.courseLength })}</Fact>
        <Fact label={t("turns")}>
          <span className="tabular-nums">{circuit.turns}</span>
          <span className="block text-xs font-normal text-fg-3">
            {t(`circuitType.${circuit.type}` as "circuitType.RACE")} ·{" "}
            {t(`direction.${circuit.direction}` as "direction.CLOCKWISE")}
          </span>
        </Fact>
      </dl>

      {race.schedule.length > 1 ? (
        <details className="mt-4 text-sm text-fg-2">
          <summary className="cursor-pointer text-xs font-medium text-fg-2 hover:text-fg-1">
            {t("schedule")}
          </summary>
          <ol className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {race.schedule.map((session) => (
              <li key={session.kind} className="flex justify-between gap-3 rounded-lg bg-ink-0/50 px-3 py-1.5">
                <span>{t(`session.${session.kind}`)}</span>
                <span dir="ltr" className="tabular-nums text-fg-2">
                  {session.date}
                  {session.time ? ` ${session.time}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  );
}
