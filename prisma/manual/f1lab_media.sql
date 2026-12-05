-- Phase 3: openly licensed images (Wikimedia Commons) next to the existing portraits and logos.
-- Nothing here replaces or deletes driver_portrait rows or files in public/assets.
-- Requires prisma/manual/f1lab_schema.sql. Review before applying. Safe to run more than once.

CREATE TABLE IF NOT EXISTS f1lab.media_asset (
  id bigserial PRIMARY KEY,
  entity_kind varchar(16) NOT NULL,
  entity_id varchar(100) NOT NULL,
  -- '2024' when the file has a point-in-time year on Wikidata, else 'default'.
  season_key varchar(16) NOT NULL DEFAULT 'default',
  role varchar(16) NOT NULL,
  source varchar(16) NOT NULL,
  file_title varchar(255) NOT NULL,
  source_page_url text NOT NULL,
  -- Commons thumbnail (used until the file is mirrored to object storage).
  remote_url text NOT NULL,
  -- Set once scripts/media/commons-fetch.mjs --upload has stored WebP variants in object storage.
  object_key varchar(512),
  width integer,
  height integer,
  mime varchar(64),
  license_code varchar(64) NOT NULL,
  license_url text,
  author text,
  credit_text text NOT NULL,
  is_preferred boolean NOT NULL DEFAULT false,
  quality_score integer NOT NULL DEFAULT 0,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT media_asset_unique UNIQUE (entity_kind, entity_id, role, file_title),
  CONSTRAINT media_asset_kind_check CHECK (entity_kind IN ('driver', 'constructor', 'circuit', 'engine', 'tyre')),
  CONSTRAINT media_asset_role_check CHECK (role IN ('portrait', 'logo', 'photo', 'track')),
  CONSTRAINT media_asset_season_check CHECK (season_key = 'default' OR season_key ~ '^[0-9]{4}$')
);
CREATE INDEX IF NOT EXISTS media_asset_entity_idx ON f1lab.media_asset (entity_kind, entity_id, role);
