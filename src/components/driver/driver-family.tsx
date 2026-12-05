import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/chrome/country-flag";
import { listRowClass } from "@/components/archive/list-row";
import { SectionHeading } from "@/components/archive/section-heading";
import { DriverAvatar } from "@/components/driver/driver-avatar";
import { driverHref } from "@/lib/driver/routes";
import type { DriverFamilyLink } from "@/lib/driver/types";

type DriverFamilyProps = {
  family: DriverFamilyLink[];
  season: number;
};

export function DriverFamily({ family, season }: DriverFamilyProps) {
  const t = useTranslations("Family");
  if (family.length === 0) return null;

  return (
    <section className="mt-14">
      <SectionHeading index={2} kicker={t("kicker")} title={t("title")} />
      <ul className="grid border-t border-line md:grid-cols-2 md:gap-x-8">
        {family.map((link) => (
          <li key={`${link.otherDriverId}-${link.type}`}>
            <div className={listRowClass}>
              <DriverAvatar
                portraits={link.portraits}
                season={season}
                abbreviation={link.otherDriverAbbreviation}
                fullName={link.otherDriverName}
                variant="row"
              />
              <Link
                href={driverHref(link.otherDriverId, season)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <CountryFlag alpha2={link.nationalityAlpha2} name={link.nationalityName} />
                  <span lang="en" className="truncate text-fg-1">{link.otherDriverName}</span>
                </span>
                <span className="t-kicker shrink-0">
                  {t.has(link.type) ? t(link.type) : (
                    <span lang="en" dir="ltr">{link.type.replace(/_/g, " ")}</span>
                  )}
                </span>
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
