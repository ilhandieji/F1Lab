export type SampleQuery = { id: string; sql: string };

/** Starter queries shown in the SQL tab. Titles live in messages (Playground.samples.<id>). */
export const SAMPLE_QUERIES: SampleQuery[] = [
  {
    id: "mostWins",
    sql: `SELECT d.name, d.nationality, d.wins, d.titles, d.starts,
       round(100.0 * d.wins / nullif(d.starts, 0), 1) AS win_rate
FROM drivers d
ORDER BY d.wins DESC
LIMIT 20;`,
  },
  {
    id: "winsBySeason",
    sql: `SELECT r.year, d.name, count(*) AS wins
FROM results r JOIN drivers d ON d.id = r.driver_id
WHERE r.session = 'race' AND r.position = 1
GROUP BY ALL
QUALIFY row_number() OVER (PARTITION BY r.year ORDER BY count(*) DESC) = 1
ORDER BY r.year DESC;`,
  },
  {
    id: "fromPole",
    sql: `SELECT r.year,
       count(*) FILTER (WHERE r.grid = 1) AS wins_from_pole,
       count(*) AS races,
       round(100.0 * count(*) FILTER (WHERE r.grid = 1) / count(*), 1) AS pct
FROM results r
WHERE r.session = 'race' AND r.position = 1
GROUP BY r.year ORDER BY r.year;`,
  },
  {
    id: "fastestPitStops",
    sql: `SELECT p.year, p.round, d.name, c.name AS team, p.lap, p.time_ms / 1000.0 AS seconds
FROM pit_stops p
JOIN drivers d ON d.id = p.driver_id
JOIN constructors c ON c.id = p.constructor_id
WHERE p.time_ms IS NOT NULL
ORDER BY p.time_ms
LIMIT 25;`,
  },
  {
    id: "lapLeaders",
    sql: `SELECT d.name, count(*) AS laps_led
FROM laps l JOIN drivers d ON d.id = l.driver_id
WHERE l.session = 'R' AND l.position = 1
GROUP BY d.name ORDER BY laps_led DESC LIMIT 20;`,
  },
  {
    id: "wetRaces",
    sql: `SELECT ra.year, ra.grand_prix, w.precipitation_mm, w.air_temp_c, d.name AS winner
FROM weather w
JOIN races ra ON ra.race_id = w.race_id
JOIN results r ON r.race_id = w.race_id AND r.session = 'race' AND r.position = 1
JOIN drivers d ON d.id = r.driver_id
WHERE w.rainfall AND w.session = 'R'
ORDER BY w.precipitation_mm DESC NULLS LAST
LIMIT 30;`,
  },
  {
    id: "teammates",
    sql: `-- Qualifying head-to-head between team-mates in one season
WITH q AS (
  SELECT q.year, q.race_id, q.constructor_id, q.driver_id, q.position FROM qualifying q WHERE q.year = 2024
)
SELECT a.constructor_id AS team, da.name AS driver, db.name AS teammate,
       count(*) FILTER (WHERE a.position < b.position) AS ahead,
       count(*) FILTER (WHERE a.position > b.position) AS behind
FROM q a JOIN q b ON a.race_id = b.race_id AND a.constructor_id = b.constructor_id AND a.driver_id < b.driver_id
JOIN drivers da ON da.id = a.driver_id JOIN drivers db ON db.id = b.driver_id
GROUP BY ALL ORDER BY team;`,
  },
  {
    id: "circuitTemps",
    sql: `SELECT c.name AS circuit, round(avg(w.air_temp_c), 1) AS avg_air_c, count(*) AS races
FROM weather w
JOIN races ra ON ra.race_id = w.race_id
JOIN circuits c ON c.id = ra.circuit_id
WHERE w.source = 'open-meteo'
GROUP BY c.name HAVING count(*) >= 5
ORDER BY avg_air_c DESC;`,
  },
];
