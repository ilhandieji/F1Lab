import { CountryFlag } from "@/components/chrome/country-flag";
import { TeamLogo } from "@/components/grid/team-logo";
import { Link } from "@/i18n/navigation";
import { constructorHref } from "@/lib/constructor/routes";
import { driverHref } from "@/lib/driver/routes";
import type { TeamInfo } from "@/lib/grid/types";

const linkClass =
  "underline decoration-white/20 underline-offset-2 transition hover:text-red-300 hover:decoration-red-400/50";

type DriverCellProps = {
  driver: { id: string; name: string; nationalityAlpha2: string | null; nationalityName: string | null };
  season?: number;
};

export function DriverCell({ driver, season }: DriverCellProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <CountryFlag alpha2={driver.nationalityAlpha2} name={driver.nationalityName} />
      <Link href={driverHref(driver.id, season)} lang="en" className={`truncate font-medium text-white ${linkClass}`}>
        {driver.name}
      </Link>
    </span>
  );
}

export function TeamCell({ team, season }: { team: TeamInfo; season?: number }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <TeamLogo team={team} size="tiny" />
      <Link href={constructorHref(team.id, season)} lang="en" className={`truncate text-white/80 ${linkClass}`}>
        {team.name}
      </Link>
    </span>
  );
}

export function Mono({ children, muted = false }: { children: React.ReactNode; muted?: boolean }) {
  if (children === null || children === undefined || children === "") {
    return <span className="text-white/35">—</span>;
  }
  return <span className={`tabular-nums ${muted ? "text-white/65" : "text-white"}`}>{children}</span>;
}
