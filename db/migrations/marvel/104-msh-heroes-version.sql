-- 104: msh_heroes.version - a counter the server can use to tell a stale save
-- of a hero from a fresh one.
--
-- A player's save from the sheet replaces the whole `sheet`, so a sheet left
-- open while something else changed the hero puts the old values back.
-- `updated_at` cannot catch that: datetime('now') is one second fine, and the
-- GM's change to Health, Karma, the pool or the fund does not set it.
--
-- This adds the column and nothing else. Every hero starts at 0, and no code
-- reads or raises it yet.
ALTER TABLE msh_heroes ADD COLUMN version INTEGER NOT NULL DEFAULT 0;

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('104-msh-heroes-version.sql');
