import { Link } from "@/i18n/navigation";
import { constructorHref } from "@/lib/constructor/routes";
import type { TeamInfo } from "@/lib/grid/types";

type TeamNameLinkProps = {
  team: TeamInfo;
  year: number;
  className?: string;
};

export function TeamNameLink({ team, year, className }: TeamNameLinkProps) {
  return (
    <Link
      href={constructorHref(team.id, year)}
      className={
        className ??
        "underline decoration-line-strong underline-offset-2 transition-colors hover:text-signal-ink hover:decoration-signal/50"
      }
    >
      {team.name}
    </Link>
  );
}
