import { useTranslations } from "next-intl";
import { SectionHeading } from "@/components/ui/section-heading";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/entity/country-flag";
import { focusRing } from "@/components/ui/focus";
import { constructorHref } from "@/lib/constructor/routes";
import { formatGroupedNumber } from "@/lib/format/number";
import type {
  ConstructorStanding,
  ConstructorStandingsEmptyCode,
  ConstructorStandingsNoteCode,
} from "@/lib/grid/types";
import { TeamLogo } from "@/components/entity/team-logo";

type ConstructorStandingsProps = {
  year: number;
  standings: ConstructorStanding[];
  note: ConstructorStandingsNoteCode | null;
  emptyMessage: ConstructorStandingsEmptyCode | null;
};

export function ConstructorStandings({
  year,
  standings,
  note,
  emptyMessage,
}: ConstructorStandingsProps) {
  const t = useTranslations("Grid");
  const common = useTranslations("Common");

  const leaderPoints = Math.max(1, ...standings.map((s) => s.points));
  return (
    <section id="grid-constructors-panel" role="tabpanel" aria-labelledby="grid-constructors-tab">
      <SectionHeading
        index={2}
        kicker={t("wcc")}
        title={t("constructorsStandings")}
        aside={<p className="max-w-sm text-sm text-fg-2">{t("teamPoints", { year })}</p>}
      />

      {standings.length > 0 ? (
        <>
          <ol className="grid border-t border-line" aria-label={t("standingsLabel", { year })}>
            {standings.map(({ team, position, points }, index) => (
              <li
                key={team.id}
                className="grid min-h-16 grid-cols-[2.5rem_auto_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-line px-1 transition-colors duration-150 hover:bg-ink-2 md:grid-cols-[3rem_auto_minmax(0,1fr)_minmax(8rem,18rem)_auto] md:px-2"
              >
                <span dir="ltr" className={`text-center ${index === 0 ? "t-display text-3xl text-fg-1" : "t-slate text-fg-2"}`}>
                  {position}
                </span>
                <TeamLogo team={team} size={index === 0 ? "default" : "compact"} />
                <Link href={constructorHref(team.id, year)} className={`flex min-w-0 items-center gap-2 py-2 ${focusRing}`}>
                  <span lang="en" className={`truncate text-fg-1 ${index === 0 ? "t-title text-2xl" : "text-base"}`}>
                    {team.name}
                  </span>
                  <CountryFlag alpha2={team.countryAlpha2} name={team.countryName} />
                </Link>
                <div aria-hidden="true" className="hidden h-1 overflow-hidden rounded-full bg-ink-3 md:block">
                  <span
                    className={`block h-full rounded-full ${index === 0 ? "bg-signal" : "bg-fg-3"}`}
                    style={{ width: `${Math.max(2, (points / leaderPoints) * 100)}%` }}
                  />
                </div>
                <p className="flex items-baseline gap-1 pe-1">
                  <span dir="ltr" className="figure text-lg text-fg-1">{formatGroupedNumber(points, 2)}</span>
                  <span className="text-[11px] text-fg-3">{common("pts")}</span>
                </p>
              </li>
            ))}
          </ol>
          {note ? <p className="mt-4 text-xs leading-6 text-fg-3">{t(`notes.${note}`)}</p> : null}
        </>
      ) : (
        <p className="text-sm leading-6 text-fg-2">{t(`empty.${emptyMessage ?? "unavailable"}`, { year })}</p>
      )}
    </section>
  );
}
