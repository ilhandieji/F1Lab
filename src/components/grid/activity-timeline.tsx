import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ChevronRight } from "lucide-react";
import { focusRing } from "@/components/ui/focus";
import { GrandPrixName } from "@/components/entity/grand-prix-name";
import { driverHref } from "@/lib/driver/routes";
import type { ActivityChangeKind, ActivityEvent } from "@/lib/grid/types";
import { DriverNameList } from "./driver-name-link";
import { TeamLogo } from "@/components/entity/team-logo";

const changeColor: Record<ActivityChangeKind, string> = {
  transfer: "text-caution",
  return: "text-gain",
  substitution: "text-signal-ink",
  "lineup-change": "text-fg-2",
};

export function ActivityTimeline({ events, year }: { events: ActivityEvent[]; year: number }) {
  const t = useTranslations("Grid");

  if (events.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-ink-2 p-4 text-sm leading-6 text-fg-2">
        {t("settledLineup")}
      </p>
    );
  }

  return (
    <ol
      className="ms-2 grid list-none gap-5 border-s border-line-strong py-1 ps-4 md:ms-4 md:ps-6"
      aria-label={t("timelineLabel")}
    >
      {events.map((event) => (
        <li className="relative min-w-0" key={event.round}>
          <span
            className="absolute -start-[1.45rem] top-0 grid h-6 w-6 place-items-center rounded-full border border-signal/40 bg-ink-2 text-[10px] text-signal-ink md:-start-[1.95rem] font-semibold"
            aria-hidden="true"
          >
            {event.round}
          </span>
          <div className="mb-2 flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
            <h3 className="text-sm text-fg-1 font-semibold">
              <GrandPrixName
                name={event.name}
                countryAlpha2={event.countryAlpha2}
                countryName={event.countryName}
              />
            </h3>
            <span className="text-[11px] font-medium text-fg-2">
              {t("seatChangeCount", { count: event.changes.length })}
            </span>
          </div>
          <div className="grid gap-2 lg:grid-cols-2">
            {event.changes.map((change) => (
              <article
                className="min-w-0 rounded-xl border border-line bg-ink-2/80 p-3"
                key={`${event.round}-${change.team.id}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <TeamLogo team={change.team} size="compact" />
                  <h4 className="min-w-0 flex-1 truncate text-sm font-medium text-fg-1">
                    {change.team.name}
                  </h4>
                  <span
                    className={`shrink-0 text-[11px] font-medium ${changeColor[change.kind]}`}
                  >
                    {t(`changes.${change.kind}`)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                  <div className="grid min-w-0 gap-1">
                    <span className="text-[11px] font-medium text-fg-2">
                      {t("out")}
                    </span>
                    <strong className="break-words text-xs leading-5 text-fg-1">
                      {change.outgoing.length > 0 ? (
                        <DriverNameList drivers={change.outgoing} year={year} />
                      ) : (
                        t("noPriorSeat")
                      )}
                    </strong>
                  </div>
                  <ChevronRight className="text-signal-ink rtl:rotate-180" size={14} aria-hidden="true" />
                  <div className="grid min-w-0 gap-1">
                    <span className="text-[11px] font-medium text-fg-2">
                      {t("in")}
                    </span>
                    <strong className="break-words text-xs leading-5 text-fg-1">
                      {change.incoming.length > 0 ? (
                        <DriverNameList drivers={change.incoming} year={year} />
                      ) : (
                        t("seatVacant")
                      )}
                    </strong>
                  </div>
                </div>
                {change.stints.length > 0 ? (
                  <div className="mt-3 grid gap-1 border-t border-line pt-2 text-xs text-fg-2">
                    {change.stints.map((stint) => {
                      const driverName =
                        change.incoming.find((driver) => driver.id === stint.driverId)?.name ??
                        stint.driverId;

                      return (
                        <p key={stint.driverId}>
                          <Link
                            href={driverHref(stint.driverId, year)}
                            className={`font-semibold text-fg-1 underline decoration-line-strong underline-offset-2 hover:text-signal-ink ${focusRing}`}
                          >
                            {driverName}:
                          </Link>{" "}
                          <span dir="ltr">
                            {stint.endRound !== stint.startRound
                              ? t("racedRounds", { start: stint.startRound, end: stint.endRound })
                              : t("racedRound", { round: stint.startRound })}
                            {" · "}
                            {t("gpWeekends", { count: stint.weekends })}
                          </span>
                        </p>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
