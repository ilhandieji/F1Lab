import { useTranslations } from "next-intl";
import { GrandPrixName } from "@/components/chrome/grand-prix-name";
import { raceHref } from "@/lib/race/routes";
import { ResultMarks } from "@/components/chrome/result-marks";
import { TeamLogo } from "@/components/grid/team-logo";
import type { DriverRaceResult, DriverSeasonView, DriverSprintResult } from "@/lib/driver/types";
import type { TeamInfo } from "@/lib/grid/types";

type DriverRaceLogProps = {
  view: DriverSeasonView;
};

type ResultRow = {
  key: string;
  round: number;
  grandPrixName: string;
  countryAlpha2: string | null;
  countryName: string | null;
  team: TeamInfo;
  race: DriverRaceResult | null;
  sprint: DriverSprintResult | null;
};

function resultRows(races: DriverRaceResult[], sprints: DriverSprintResult[]): ResultRow[] {
  const sprintByRound = new Map(sprints.map((sprint) => [sprint.round, sprint]));
  const raceRounds = new Set(races.map((race) => race.round));
  const rows: ResultRow[] = races.map((race) => ({
    key: `race-${race.round}`,
    round: race.round,
    grandPrixName: race.grandPrixName,
    countryAlpha2: race.countryAlpha2,
    countryName: race.countryName,
    team: race.team,
    race,
    sprint: sprintByRound.get(race.round) ?? null,
  }));

  for (const sprint of sprints) {
    if (raceRounds.has(sprint.round)) continue;
    rows.push({
      key: `sprint-${sprint.round}`,
      round: sprint.round,
      grandPrixName: sprint.grandPrixName,
      countryAlpha2: sprint.countryAlpha2,
      countryName: sprint.countryName,
      team: sprint.team,
      race: null,
      sprint,
    });
  }

  rows.sort((a, b) => a.round - b.round);
  return rows;
}

function SprintMark({ sprint, pointsLabel }: { sprint: DriverSprintResult | null; pointsLabel: (points: number) => string }) {
  if (!sprint) return <span className="text-fg-3">—</span>;
  return (
    <span dir="ltr" className="font-semibold tabular-nums text-fg-1">
      {sprint.finishPosition} · {pointsLabel(sprint.points)}
    </span>
  );
}

function ResultsTableColgroup({ showSprint }: { showSprint: boolean }) {
  return (
    <colgroup>
      <col className="w-10" />
      <col />
      <col className="w-[9.5rem]" />
      <col className="w-12" />
      <col className="w-[7.5rem]" />
      {showSprint ? <col className="w-[7.25rem]" /> : null}
      <col className="w-14" />
    </colgroup>
  );
}

const thBase = "pb-2 pe-3 text-start align-bottom font-medium";
const tdBase = "py-3 pe-3 align-top";

export function DriverRaceLog({ view }: DriverRaceLogProps) {
  const t = useTranslations("Common");
  const rows = resultRows(view.races, view.sprints);
  const showSprint = view.sprints.length > 0;
  const pointsLabel = (points: number) => t("pointsValue", { points });

  return (
    <section
      id="driver-races-panel"
      className="rounded-2xl border border-line bg-ink-2 p-4 md:p-5"
      role="tabpanel"
      aria-labelledby="driver-races-tab"
    >
      <div className="mb-4 border-b border-line pb-3">
        <span className="text-[11px] text-signal-ink font-semibold">
          {view.year}
        </span>
        <h2 className="t-title text-xl text-fg-1">{t("results")}</h2>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-fg-2">{t("noRaceResults")}</p>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table dir="ltr" className="w-full min-w-[40rem] table-fixed border-collapse text-start text-sm">
              <ResultsTableColgroup showSprint={showSprint} />
              <thead>
                <tr className="text-xs font-medium text-fg-2">
                  <th className={thBase}>{t("round")}</th>
                  <th className={thBase}>{t("grandPrix")}</th>
                  <th className={thBase}>{t("team")}</th>
                  <th className={`${thBase} text-end`}>{t("gridCol")}</th>
                  <th className={thBase}>{t("finish")}</th>
                  {showSprint ? <th className={thBase}>{t("sprint")}</th> : null}
                  <th className={`${thBase} text-end`}>{t("pts")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="border-t border-line">
                    <td className={`${tdBase} tabular-nums text-fg-1 font-semibold`}>{row.round}</td>
                    <td className={`${tdBase} font-medium text-fg-1`}>
                      <GrandPrixName
                        name={row.grandPrixName}
                        href={raceHref(view.year, row.round)}
                        countryAlpha2={row.countryAlpha2}
                        countryName={row.countryName}
                      />
                    </td>
                    <td className={tdBase}>
                      <div className="flex min-w-0 items-center gap-2">
                        <TeamLogo team={row.team} size="compact" />
                        <span className="truncate text-fg-1">{row.team.name}</span>
                      </div>
                    </td>
                    <td className={`${tdBase} text-end tabular-nums text-fg-1`}>
                      {row.race?.gridPosition ?? "—"}
                    </td>
                    <td className={tdBase}>
                      {row.race ? (
                        <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
                          <span className={row.race.retired ? "text-amber-200" : "font-semibold text-fg-1"}>
                            {row.race.finishPosition}
                          </span>
                          <ResultMarks pole={row.race.pole} fastestLap={row.race.fastestLap} />
                          {row.race.retirementReason ? (
                            <span lang="en" dir="ltr" className="w-full text-xs text-fg-2">{row.race.retirementReason}</span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-fg-3">—</span>
                      )}
                    </td>
                    {showSprint ? (
                      <td className={`${tdBase} whitespace-nowrap`}>
                        <SprintMark sprint={row.sprint} pointsLabel={pointsLabel} />
                      </td>
                    ) : null}
                    <td className={`${tdBase} text-end tabular-nums text-fg-1 font-semibold`}>
                      {row.race ? row.race.points : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid gap-3 md:hidden">
            {rows.map((row) => (
              <li
                key={`mobile-${row.key}`}
                className="rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(28,28,31,0.95),rgba(16,16,18,0.98))] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-signal-ink">
                      R{row.round}
                    </p>
                    <p className="mt-1 font-semibold text-fg-1">
                      <GrandPrixName
                        name={row.grandPrixName}
                        href={raceHref(view.year, row.round)}
                        countryAlpha2={row.countryAlpha2}
                        countryName={row.countryName}
                      />
                    </p>
                  </div>
                  <p className="t-title text-xl tabular-nums text-fg-1">
                    {row.race ? pointsLabel(row.race.points) : "—"}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-2 text-sm text-fg-1">
                  <TeamLogo team={row.team} size="compact" />
                  <span>{row.team.name}</span>
                </div>
                <dl className={`mt-3 grid gap-2 text-xs text-fg-2 ${showSprint ? "grid-cols-3" : "grid-cols-2"}`}>
                  <div>
                    <dt className="text-fg-2">{t("gridCol")}</dt>
                    <dd className="mt-0.5 font-semibold text-fg-1">{row.race?.gridPosition ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-fg-2">{t("finish")}</dt>
                    <dd className="mt-0.5 font-semibold text-fg-1">
                      {row.race ? (
                        <>
                          {row.race.finishPosition}
                          <ResultMarks pole={row.race.pole} fastestLap={row.race.fastestLap} />
                        </>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  {showSprint ? (
                    <div>
                      <dt className="text-fg-2">{t("sprint")}</dt>
                      <dd className="mt-0.5">
                        <SprintMark sprint={row.sprint} pointsLabel={pointsLabel} />
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {row.race?.retirementReason ? (
                  <p lang="en" dir="ltr" className="mt-2 text-xs text-fg-2">{row.race.retirementReason}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
