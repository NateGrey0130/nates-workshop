-- characters: a Splicer's constructs and the Bio-E spent on them.
--
-- A Splicer's power is the living gear it grows: Host Armor, Living Body
-- Armor, a Wing Pack, a War Mount, Gorehounds, or a Biotic's own body. Each
-- has a metabolism, a Bio-E pool rolled per level, Bio-E spent and banked at
-- each level, and the enhancements bought with it (the catalog is
-- `bio_e_items`, migration 101). A character record had nowhere to keep any of
-- it.
--
-- Ruling of 2026-12-20, taken on the recommendation: one JSON column. Not
-- taken: a child table.
--
--   bio_e  JSON array, `[]` for a character with no construct:
--          [{ "construct", "metabolism",
--             "ledger": [{ "level", "rolled", "spent", "banked" }],
--             "items":  [{ "slug", "count", "level" }] }]
--          `construct` is a `bio_e_items.constructs` value (host-armor,
--          living-body-armor, wing-pack, war-mount, gorehound, biotic-body,
--          proto-host-armor); `items[].slug` is a `bio_e_items.slug`.
--
-- The create endpoint stores it and the sheet's load returns it; nothing
-- rolls, prices or shows it yet: that is later rows of the same plan.

ALTER TABLE characters ADD COLUMN bio_e TEXT NOT NULL DEFAULT '[]';

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('102-character-bio-e.sql');
