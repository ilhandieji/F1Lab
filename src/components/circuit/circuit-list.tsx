import { useTranslations } from "next-intl";
import { CountryFlag } from "@/components/chrome/country-flag";
import { focusRing } from "@/components/chrome/focus";
import { Link } from "@/i18n/navigation";
import { CIRCUITS_HREF, circuitHref } from "@/lib/circuit/routes";
import type { CircuitSummary } from "@/lib/circuit/types";

const TYPES = ["RACE", "STREET", "ROAD"] as const;

type CircuitListProps = { circuits: CircuitSummary[]; type: string | null; total: number };

export function CircuitList({ circuits, type, total }: CircuitListProps) {
  const t = useTranslations("Circuit");
  const race = useTranslations("Race");
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-bold transition ${focusRing} ${
      active ? "border-red-400/60 bg-red-500/15 text-white" : "border-white/15 text-white/70 hover:text-white"
    }`;

  return (
    <>
      <section className="rounded-3xl border border-white/10 bg-white/3 p-5 md:p-8">
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-red-400">{t("listKicker")}</span>
        <h1 className="mt-1 text-4xl font-black uppercase tracking-[-0.06em] text-white md:text-5xl">{t("listTitle")}</h1>
        <p className="mt-2 text-sm text-white/65">{t("listIntro", { count: total })}</p>
        <nav aria-label={t("filterLabel")} className="mt-4 flex flex-wrap gap-2">
          <Link href={CIRCUITS_HREF} className={chip(type === null)} aria-current={type === null ? "page" : undefined}>
            {t("filterAll")}
          </Link>
          {TYPES.map((id) => (
            <Link
              key={id}
              href={`${CIRCUITS_HREF}?type=${id}`}
              className={chip(type === id)}
              aria-current={type === id ? "page" : undefined}
            >
              {race(`circuitType.${id}`)}
            </Link>
          ))}
        </nav>
      </section>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {circuits.map((circuit) => (
          <li key={circuit.id}>
            <Link
              href={circuitHref(circuit.id)}
              className={`flex h-full flex-col rounded-2xl border border-white/10 bg-[linear-gradient(160deg,rgba(28,28,31,0.95),rgba(16,16,18,0.98))] p-4 transition hover:border-red-400/40 ${focusRing}`}
            >
              <span className="flex items-center gap-2 text-xs text-white/60">
                <CountryFlag alpha2={circuit.countryAlpha2} name={circuit.countryName} />
                <span lang="en" className="truncate">
                  {circuit.placeName}, {circuit.countryName}
                </span>
              </span>
              <span lang="en" className="mt-2 text-lg font-black leading-tight tracking-[-0.03em] text-white">
                {circuit.name}
              </span>
              <span className="mt-auto flex items-end justify-between gap-2 pt-3 text-xs">
                <span className="font-bold text-red-300">{t("racesHeld", { count: circuit.totalRacesHeld })}</span>
                <span dir="ltr" className="tabular-nums text-white/55">
                  {circuit.firstYear && circuit.lastYear
                    ? circuit.firstYear === circuit.lastYear
                      ? circuit.firstYear
                      : t("span", { from: circuit.firstYear, to: circuit.lastYear })
                    : "—"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
