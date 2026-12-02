import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/chrome/country-flag";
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
    <section className="mt-6 rounded-2xl border border-line bg-ink-2 p-4 md:p-5">
      <div className="mb-4 border-b border-line pb-3">
        <span className="text-[10px] text-signal-ink font-semibold">{t("kicker")}</span>
        <h2 className="text-lg text-fg-1 font-semibold">{t("title")}</h2>
      </div>
      <ul className="grid gap-2">
        {family.map((link) => (
          <li key={`${link.otherDriverId}-${link.type}`}>
            <div className="flex items-center gap-3 rounded-xl border border-line bg-ink-3 px-4 py-3 transition-colors hover:border-red-500/50 hover:bg-signal/5">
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
                  <span className="truncate font-semibold text-fg-1">{link.otherDriverName}</span>
                </span>
                <span className="text-[10px] text-fg-3 font-semibold">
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
