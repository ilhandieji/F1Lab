import { useTranslations } from "next-intl";
import { CountryFlag } from "@/components/chrome/country-flag";
import { CinemaStill } from "@/components/cinema/still";
import { TeamLogo } from "@/components/grid/team-logo";
import { TitleReveal } from "@/components/motion/title-reveal";
import { decadeStill } from "@/lib/cinema/stills";
import { archiveMaxWidthClass } from "@/lib/layout";
import { getTeamLogo } from "@/lib/team-logos";
import type { ConstructorProfile } from "@/lib/constructor/types";

/** The team's own openly licensed photo, used instead of the decade still when there is one. */
export type HeroBackdrop = { src: string; credit: string; pageUrl: string; alt: string };

type ConstructorHeroProps = {
  profile: ConstructorProfile;
  season: number;
  backdrop?: HeroBackdrop | null;
};

export function ConstructorHero({ profile, season, backdrop }: ConstructorHeroProps) {
  const t = useTranslations("Common");
  const teamText = useTranslations("Constructor");
  const logo = getTeamLogo(profile.id, season);
  const team = {
    id: profile.id,
    name: profile.name,
    logoPath: logo?.src ?? null,
    lightLogo: logo?.light ?? false,
  };

  const stills = useTranslations("Stills");
  const era = decadeStill(season);
  const still = backdrop ? { ...backdrop, id: `team-${profile.id}` } : era;
  const span = t("active", { from: profile.debutYear, to: profile.careerYears.at(-1) ?? profile.debutYear });

  return (
    <CinemaStill
      key={still.id}
      still={still}
      alt={backdrop ? backdrop.alt : stills(era.id)}
      slate={`${profile.name} · ${season}`}
      textSide="start"
      dim
      priority
      className="h-[64svh] min-h-[28rem] max-h-[44rem]"
    >
      <div className={`mx-auto grid h-full w-full ${archiveMaxWidthClass} items-end gap-8 px-4 pb-12 md:grid-cols-[minmax(0,1fr)_16rem] md:px-6 md:pb-16`}>
        <div className="min-w-0">
          <p className="t-kicker flex items-center gap-2 text-fg-2">
            <span className="tally" aria-hidden="true" />
            {teamText("kicker")}
          </p>
          <TitleReveal key={profile.id} className="t-display mt-4 text-6xl text-fg-1 md:text-8xl">
            <span lang="en">{profile.name}</span>
          </TitleReveal>
          <p lang="en" className="mt-3 text-sm text-fg-2">{profile.fullName}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-fg-3">
            <CountryFlag alpha2={profile.countryAlpha2} name={profile.country} labelled={false} />
            <span lang="en">{profile.country}</span>
            <span aria-hidden="true">·</span>
            <span>{span}</span>
          </p>
          <p className="t-kicker mt-5 flex flex-wrap gap-x-4 gap-y-1 text-fg-1">
            {profile.careerTotals.championshipWins > 0 ? (
              <span>{t("constructorsChampion", { count: profile.careerTotals.championshipWins })}</span>
            ) : null}
            <span>{t("debut", { year: profile.debutYear })}</span>
          </p>
        </div>
        {team.logoPath ? (
          <div data-reveal style={{ ["--reveal-delay" as string]: "300ms" }} className="hidden h-40 items-center justify-center rounded-2xl border border-line bg-ink-0/60 p-6 md:flex">
            <TeamLogo team={team} size="hero" />
          </div>
        ) : null}
      </div>
    </CinemaStill>
  );
}
