import { useTranslations } from "next-intl";
import type { DriverProfile } from "@/lib/driver/types";
import { NationalityFlags } from "@/components/entity/country-flag";
import { distinctFullName } from "@/lib/search/name-query";
import { CinemaStill } from "@/components/media/still";
import { TitleReveal } from "@/components/motion/title-reveal";
import type { TeamBackdrop } from "@/lib/media/types";
import { archiveMaxWidthClass } from "@/components/ui/layout-classes";
import { DriverPortrait } from "./driver-portrait";

function formatLifeDates(
  profile: DriverProfile,
  bornLabel: (values: { date: string }) => string,
  bornDiedLabel: (values: { born: string; died: string }) => string,
): string {
  const born = profile.dateOfBirth;
  const died = profile.dateOfDeath;
  return died ? bornDiedLabel({ born, died }) : bornLabel({ date: born });
}

function formatNationalities(profile: DriverProfile): string {
  return profile.secondNationality
    ? `${profile.nationality} / ${profile.secondNationality}`
    : profile.nationality;
}

type DriverHeroProps = {
  profile: DriverProfile;
  season: number;
  /** Photo of the team the driver raced for that season; null shows a title card instead. */
  backdrop?: TeamBackdrop | null;
};

export function DriverHero({ profile, season, backdrop = null }: DriverHeroProps) {
  const t = useTranslations("Common");
  const driverText = useTranslations("Driver");
  const legalName = distinctFullName(profile.name, profile.fullName);
  const marks = [
    profile.careerTotals.championshipWins > 0 ? t("worldChampion", { count: profile.careerTotals.championshipWins }) : null,
    t("debut", { year: profile.debutYear }),
  ].filter(Boolean);

  return (
    <CinemaStill
      key={backdrop ? `${backdrop.teamId}-${season}` : `card-${season}`}
      still={backdrop}
      alt={backdrop ? driverText("teamCarAlt", { team: backdrop.teamName }) : ""}
      monogram={profile.permanentNumber ?? profile.abbreviation}
      slate={`${profile.permanentNumber ? `#${profile.permanentNumber} · ` : ""}${profile.abbreviation} · ${backdrop ? `${backdrop.teamName} · ` : ""}${season}`}
      textSide="start"
      dim
      priority
      className="h-[68svh] min-h-[30rem] max-h-[46rem]"
    >
      <div className={`mx-auto grid h-full w-full ${archiveMaxWidthClass} items-end gap-8 px-4 pb-12 md:grid-cols-[minmax(0,1fr)_15rem] md:px-6 md:pb-16 lg:grid-cols-[minmax(0,1fr)_18rem]`}>
        <div className="min-w-0">
          <p className="t-kicker flex items-center gap-2 text-fg-2">
            <span className="tally" aria-hidden="true" />
            {driverText("kicker")}
          </p>
          <TitleReveal key={profile.id} className="t-display mt-4 text-6xl text-fg-1 md:text-8xl">
            <span lang="en">{profile.name}</span>
          </TitleReveal>
          {legalName ? (
            <p lang="en" className="mt-3 text-sm text-fg-3">{legalName}</p>
          ) : null}
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-fg-2">
            <NationalityFlags
              primaryAlpha2={profile.nationalityAlpha2}
              primaryName={profile.nationality}
              secondAlpha2={profile.secondNationalityAlpha2}
              secondName={profile.secondNationality}
              labelled={false}
            />
            <span lang="en">{formatNationalities(profile)}</span>
            <span aria-hidden="true" className="text-fg-3">·</span>
            <span lang="en">{profile.placeOfBirth}, {profile.countryOfBirth}</span>
          </p>
          <p className="mt-1 text-sm text-fg-3">
            {formatLifeDates(profile, (values) => t("born", values), (values) => t("bornDied", values))}
          </p>
          <p className="t-kicker mt-5 flex flex-wrap gap-x-4 gap-y-1 text-fg-1">
            {marks.map((mark) => (
              <span key={mark}>{mark}</span>
            ))}
          </p>
        </div>
        <div data-reveal style={{ ["--reveal-delay" as string]: "300ms" }} className="hidden md:block">
          <DriverPortrait profile={profile} season={season} className="aspect-[4/5] w-full shadow-[0_24px_60px_rgb(0_0_0/0.55)]" />
        </div>
      </div>
    </CinemaStill>
  );
}
