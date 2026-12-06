import { useTranslations } from "next-intl";
import { DriverPortrait } from "@/components/driver/driver-portrait";
import { CountryFlag, NationalityFlags } from "@/components/entity/country-flag";
import { TeamLogo } from "@/components/entity/team-logo";
import type { ConstructorProfile } from "@/lib/constructor/types";
import type { DriverProfile } from "@/lib/driver/types";
import { getTeamLogo } from "@/lib/media/team-logos";

export function DriverProfileFocusBar({
  profile,
  season,
}: {
  profile: DriverProfile;
  season: number;
}) {
  const t = useTranslations("Common");

  return (
    <section
      className="mb-6 flex items-center gap-4 rounded-2xl border border-line bg-ink-2 p-3 md:p-4"
      aria-label={profile.fullName}
    >
      <DriverPortrait profile={profile} season={season} className="h-20 w-20 shrink-0 md:h-24 md:w-24" />
      <div className="min-w-0">
        <p className="text-[10px] text-signal-ink font-semibold">{t("results")}</p>
        <h1 className="t-title flex min-w-0 items-center gap-2 text-xl text-fg-1 md:text-2xl">
          <NationalityFlags
            primaryAlpha2={profile.nationalityAlpha2}
            primaryName={profile.nationality}
            secondAlpha2={profile.secondNationalityAlpha2}
            secondName={profile.secondNationality}
          />
          <span lang="en" className="truncate">{profile.fullName}</span>
        </h1>
        <p className="text-sm text-fg-2">{t("seasonLabel", { year: season })}</p>
      </div>
    </section>
  );
}

export function ConstructorProfileFocusBar({
  profile,
  season,
}: {
  profile: ConstructorProfile;
  season: number;
}) {
  const t = useTranslations("Common");
  const logo = getTeamLogo(profile.id, season);
  const team = {
    id: profile.id,
    name: profile.name,
    logoPath: logo?.src ?? null,
    lightLogo: logo?.light ?? false,
  };

  return (
    <section
      className="mb-6 flex items-center gap-4 rounded-2xl border border-line bg-ink-2 p-3 md:p-4"
      aria-label={profile.name}
    >
      <div className="flex shrink-0 items-center justify-center rounded-xl border border-line bg-ink-0/60 px-3 py-2 md:px-4">
        <TeamLogo team={team} size="hero" className="!h-16 !w-[4.5rem] md:!h-20 md:!w-28" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] text-signal-ink font-semibold">{t("results")}</p>
        <h1 className="t-title flex min-w-0 items-center gap-2 text-xl text-fg-1 md:text-2xl">
          <CountryFlag alpha2={profile.countryAlpha2} name={profile.country} />
          <span lang="en" className="truncate">{profile.name}</span>
        </h1>
        <p className="text-sm text-fg-2">{t("seasonLabel", { year: season })}</p>
      </div>
    </section>
  );
}
