-- Phase 2 tables: lap-by-lap data, stints, race control, weather, circuit maps, wiki text.
-- Requires prisma/manual/f1lab_schema.sql. Review before applying. Safe to run more than once.
-- No foreign keys into "public": F1DB re-imports drop and recreate those tables.

-- One row per driver per lap per session.
-- session: Jolpica / OpenF1 session code: R, SR, FP1-FP3, Q1-Q3, SQ1-SQ3.
CREATE TABLE IF NOT EXISTS f1lab.lap_time (
  race_id integer NOT NULL,
  session varchar(8) NOT NULL,
  driver_id varchar(100) NOT NULL,
  lap smallint NOT NULL,
  position smallint,
  time_ms integer,
  sector1_ms integer,
  sector2_ms integer,
  sector3_ms integer,
  speed_i1 smallint,
  speed_i2 smallint,
  speed_st smallint,
  is_pit_out_lap boolean,
  source varchar(16) NOT NULL,
  CONSTRAINT lap_time_pkey PRIMARY KEY (race_id, session, driver_id, lap)
);
CREATE INDEX IF NOT EXISTS lap_time_driver_idx ON f1lab.lap_time (driver_id);

-- Tyre stints (OpenF1, 2023 onward).
CREATE TABLE IF NOT EXISTS f1lab.stint (
  race_id integer NOT NULL,
  session varchar(8) NOT NULL,
  driver_id varchar(100) NOT NULL,
  stint smallint NOT NULL,
  compound varchar(16),
  lap_start smallint,
  lap_end smallint,
  tyre_age_at_start smallint,
  CONSTRAINT stint_pkey PRIMARY KEY (race_id, session, driver_id, stint)
);

-- Race control messages: flags, safety car, VSC, penalties (OpenF1, 2023 onward).
CREATE TABLE IF NOT EXISTS f1lab.race_control (
  race_id integer NOT NULL,
  session varchar(8) NOT NULL,
  seq integer NOT NULL,
  at timestamptz NOT NULL,
  lap smallint,
  category varchar(32),
  flag varchar(32),
  scope varchar(16),
  driver_id varchar(100),
  message text NOT NULL,
  CONSTRAINT race_control_pkey PRIMARY KEY (race_id, session, seq)
);

-- Weather summary per session.
-- source 'openf1' = trackside station (2023+), 'open-meteo' = ERA5 reanalysis at the circuit (1950+).
CREATE TABLE IF NOT EXISTS f1lab.session_weather (
  race_id integer NOT NULL,
  session varchar(8) NOT NULL,
  source varchar(16) NOT NULL,
  air_temp_c numeric(4,1),
  track_temp_c numeric(4,1),
  humidity_pct numeric(4,1),
  wind_speed_kmh numeric(5,1),
  precipitation_mm numeric(5,1),
  rainfall boolean,
  weather_code smallint,
  CONSTRAINT session_weather_pkey PRIMARY KEY (race_id, session, source)
);

-- Track outline as GeoJSON (bacinger/f1-circuits, MIT).
CREATE TABLE IF NOT EXISTS f1lab.circuit_geometry (
  circuit_id varchar(100) NOT NULL,
  source varchar(32) NOT NULL,
  source_id varchar(100) NOT NULL,
  geojson jsonb NOT NULL,
  length_m integer,
  CONSTRAINT circuit_geometry_pkey PRIMARY KEY (circuit_id)
);

-- Wikidata / Wikipedia links and summaries (CC BY-SA, shown with attribution).
CREATE TABLE IF NOT EXISTS f1lab.entity_wiki (
  entity_kind varchar(16) NOT NULL,
  entity_id varchar(100) NOT NULL,
  wikidata_qid varchar(16),
  enwiki_title varchar(255),
  fawiki_title varchar(255),
  summary_en text,
  summary_fa text,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT entity_wiki_pkey PRIMARY KEY (entity_kind, entity_id),
  CONSTRAINT entity_wiki_kind_check
    CHECK (entity_kind IN ('driver', 'constructor', 'circuit', 'grand_prix'))
);

-- Mapping from F1DB races to OpenF1 sessions.
CREATE TABLE IF NOT EXISTS f1lab.openf1_session (
  race_id integer NOT NULL,
  session varchar(8) NOT NULL,
  meeting_key integer NOT NULL,
  session_key integer NOT NULL,
  CONSTRAINT openf1_session_pkey PRIMARY KEY (race_id, session),
  CONSTRAINT openf1_session_key_unique UNIQUE (session_key)
);
