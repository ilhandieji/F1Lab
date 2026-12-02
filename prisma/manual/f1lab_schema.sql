-- F1Lab-owned schema. Everything F1Lab adds on top of F1DB lives here, so
-- re-importing the F1DB dump into "public" never touches F1Lab data.
-- Review this script before applying it. It is not run by the application.
-- Safe to run more than once.

CREATE SCHEMA IF NOT EXISTS f1lab;

-- Progress of ingest scripts (scripts/ingest, scripts/media).
-- One row per (source, scope), e.g. ('jolpica-laps', '2024/5'), so a script
-- that stops half way resumes where it left off.
CREATE TABLE IF NOT EXISTS f1lab.sync_state (
  source varchar(64) NOT NULL,
  scope varchar(128) NOT NULL,
  status varchar(16) NOT NULL,
  rows_written integer NOT NULL DEFAULT 0,
  message text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sync_state_pkey PRIMARY KEY (source, scope),
  CONSTRAINT sync_state_status_check
    CHECK (status IN ('running', 'done', 'failed', 'skipped'))
);
