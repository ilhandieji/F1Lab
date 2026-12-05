import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/chrome/country-flag";
import { listRowClass } from "@/components/archive/list-row";
import { SectionHeading } from "@/components/archive/section-heading";
import { TeamLogo } from "@/components/grid/team-logo";
import { constructorHref } from "@/lib/constructor/routes";
import { getTeamLogo } from "@/lib/team-logos";
import type { ConstructorChronologyLink } from "@/lib/constructor/types";

type ConstructorChronologyProps = {
  links: ConstructorChronologyLink[];
};

function formatYears(from: number, to: number | null): string {
  return to === null || to === from ? String(from) : `${from}–${to}`;
}

export function ConstructorChronology({ links }: ConstructorChronologyProps) {
  const t = useTranslations("Constructor");
  if (links.length === 0) return null;

  return (
    <section className="mt-14">
      <SectionHeading index={2} kicker={t("heritage")} title={t("previousNames")} />
      <p className="-mt-3 mb-5 max-w-2xl text-sm text-fg-2">{t("previousNamesDescription")}</p>
      <ul className="grid border-t border-line md:grid-cols-2 md:gap-x-8">
        {links.map((link) => {
          const logo = getTeamLogo(link.otherConstructorId, link.yearFrom);
          const team = {
            id: link.otherConstructorId,
            name: link.otherConstructorName,
            logoPath: logo?.src ?? null,
            lightLogo: logo?.light ?? false,
          };
          return (
            <li key={`${link.otherConstructorId}-${link.yearFrom}`}>
              <div className={listRowClass}>
                <TeamLogo team={team} size="compact" />
                <Link
                  href={constructorHref(link.otherConstructorId, link.yearFrom)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-3"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CountryFlag
                      alpha2={link.otherConstructorCountryAlpha2}
                      name={link.otherConstructorCountryName}
                    />
                    <span lang="en" className="truncate text-fg-1">{link.otherConstructorName}</span>
                  </span>
                  <span dir="ltr" className="t-kicker shrink-0">
                    {formatYears(link.yearFrom, link.yearTo)}
                  </span>
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
