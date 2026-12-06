---
name: f1-season-audit
description: Audits an F1Lab season from Prisma queries through grid builders to the UI, including opening-grid membership, standings, duplicates, and year-aware logos. Use when the user asks for a season audit, historical-data check, or grid correctness review.
disable-model-invocation: true
---

# F1 season audit

Audit one season, or the code path that builds every season. Do not change data unless the user asks.

1. Trace the path: `getSeasonRecords` → `TeamCatalog`, `OpeningGridBuilder`, `ConstructorStandingsBuilder`, `SeasonActivityBuilder` → `getSeasonGrid` → `GridExplorer`.
2. Check the relationships you touch: `driver`, `constructor`, `season_driver`, `season_constructor`, `season_entrant`, `season_entrant_driver`, and `race_data`.
3. Keep opening-grid membership separate from later race participation. Opening membership is a non-test entrant whose `rounds` include the first race round, with one constructor confirmed by that round's result or only one constructor declared, and a `season_driver_standing` row. Later starts, transfers, and substitutions belong to season activity. `test_driver` rows belong in `testDrivers`.
4. Check standings against `season_driver_standing` and `season_constructor_standing` before any points sum. Look for duplicate driver or constructor ids in the view model. Confirm `getTeamLogo(constructorId, year)` and that a missing asset stays `null`.
5. Report evidence (model, field, file), the assumption you made, and anything the rows do not settle. Do not fill gaps with outside race knowledge.
6. Do not run destructive database commands. Do not print `DATABASE_URL` or bulk row dumps. If PostgreSQL is not reachable, audit the code path and say the rows were not checked.
