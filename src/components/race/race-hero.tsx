import { useTranslations } from "next-intl";
import { CountryFlag } from "@/components/chrome/country-flag";
import { Link } from "@/i18n/navigation";
import { circuitHref } from "@/lib/circuit/routes";
import type { RaceWeekend } from "@/lib/race/types";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-white">{children}</dd>
    </div>
  );
}

export function RaceHero({ race }: { race: RaceWeekend }) {
  const t = useTranslations("Race");
  const { circuit } = race;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/3 p-5 md:p-8">
      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-red-400">
        {t("roundOf", { round: race.round, total: race.roundsInSeason })} · {race.year}
      </span>
      <h1 lang="en" className="mt-1 flex flex-wrap items-center gap-3 text-3xl font-black uppercase leading-[0.95] tracking-[-0.05em] text-white md:text-5xl">
        <CountryFlag alpha2={circuit.countryAlpha2} name={circuit.countryName} className="scale-150" />
        {race.grandPrixName}
      </h1>
      <p lang="en" className="mt-2 text-sm text-white/55">{race.officialName}</p>

      {race.driversChampionshipDecider || race.constructorsChampionshipDecider ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {race.driversChampionshipDecider ? (
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-xs font-bold text-amber-200">
              {t("driversDecider")}
            </span>
          ) : null}
          {race.constructorsChampionshipDecider ? (
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-xs font-bold text-amber-200">
              {t("constructorsDecider")}
            </span>
          ) : null}
        </div>
      ) : null}

      <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Fact label={t("circuit")}>
          <Link
            href={circuitHref(circuit.id)}
            lang="en"
            className="underline decoration-white/20 underline-offset-2 hover:text-red-300"
          >
            {circuit.name}
          </Link>
          <span lang="en" className="block text-xs font-normal text-white/55">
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
            <span className="block text-xs font-normal text-white/55">
              {t("scheduledLaps", { laps: race.scheduledLaps })}
            </span>
          ) : null}
        </Fact>
        <Fact label={t("distance")}>{t("distanceValue", { km: race.distance })}</Fact>
        <Fact label={t("lapLength")}>{t("distanceValue", { km: circuit.courseLength })}</Fact>
        <Fact label={t("turns")}>
          <span className="tabular-nums">{circuit.turns}</span>
          <span className="block text-xs font-normal text-white/55">
            {t(`circuitType.${circuit.type}` as "circuitType.RACE")} ·{" "}
            {t(`direction.${circuit.direction}` as "direction.CLOCKWISE")}
          </span>
        </Fact>
      </dl>

      {race.schedule.length > 1 ? (
        <details className="mt-4 text-sm text-white/75">
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.14em] text-white/60 hover:text-white">
            {t("schedule")}
          </summary>
          <ol className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {race.schedule.map((session) => (
              <li key={session.kind} className="flex justify-between gap-3 rounded-lg bg-black/20 px-3 py-1.5">
                <span>{t(`session.${session.kind}`)}</span>
                <span dir="ltr" className="tabular-nums text-white/60">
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
