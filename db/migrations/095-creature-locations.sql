-- creature_locations: S.D.C. and M.D.C. BY LOCATION for a creature, one row per
-- named part - hands, arms, legs, neck, head, main body.
--
-- `creatures` (migration 074) holds one whole-body `sdc` formula and one `mdc`,
-- and nothing can hold the parts. Dead Reign prints its zombies' S.D.C. by
-- location (core book pp.36-38 and 181-182; Dark Places, Fear the Reaper and
-- Civilization Gone the same way), and Splicers prints its War Mounts' M.D.C.
-- by location (a Dracos's heads at 210 M.D.C. each; War Mounts are filed as
-- creatures). So the parts are rows here, the shape `vehicle_locations`
-- (migration 048) gives a vessel.
--
-- Ruling of 2026-12-20, taken on the recommendation: modelled on
-- `vehicle_locations`; the option not taken was per-location columns on
-- `creatures`, which would fix the set of parts every species may have.
--
-- Unlike `vehicle_locations`, `sdc` and `mdc` are TEXT: a species prints DICE
-- as often as fixed numbers, and the creature's own `sdc` and `mdc` are
-- formula TEXT in the grammar of js/creature-roll.js for the same reason. A part
-- carries either one or both, as the book prints it. `note` keeps printed
-- wording a formula cannot ("destroying the head kills it"). `ordinal` is
-- the printed order, so a reader can set the block the way the book does.
--
-- ON DELETE CASCADE: a part means nothing without its species. The parent's
-- `slug` is NOT NULL UNIQUE, which a REFERENCES needs, and migration 094's
-- rebuild of `creatures` kept it so.
--
-- Nothing writes or reads the table yet: the data plans fill it, and rendering
-- it is a later PR.
--
-- THE FILE NUMBER IS A PLACEHOLDER, claimed at merge (CLAUDE.md -> Naming).
CREATE TABLE IF NOT EXISTS creature_locations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  creature_slug TEXT NOT NULL REFERENCES creatures(slug) ON DELETE CASCADE,
  location      TEXT NOT NULL,
  sdc           TEXT,
  mdc           TEXT,
  note          TEXT,
  ordinal       INTEGER,
  UNIQUE (creature_slug, location)
);

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('095-creature-locations.sql');
