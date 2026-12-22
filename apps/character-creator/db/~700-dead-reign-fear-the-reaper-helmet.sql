-- Fear the Reaper: the motorcycle helmet, printed 41.
-- 1 gear row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~700-dead-reign-fear-the-reaper-helmet.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Production held no Motorcycle Helmet and no dead-reign gear row on 2026-12-21
-- (catalog-diff --remote); the HU/Nightbane Padded, Riot and Combat Helmets are
-- different items. The helmet is the only gear row, as ruled 2026-12-20; the
-- +2 head-butt damage is a note in its description. The Walkie-Talkie Set, Tool
-- Box and Medical Supplies of printed 26 are random-table items with no price or
-- stat, and production holds the same items (Walkie-Talkie, Tool Kit, Medical
-- Kit), so they are not written. No price is printed: cost is NULL. Read off
-- the text layer of cache p042 (folio 41).

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('motorcycle-helmet', 'Motorcycle Helmet', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 14, 50, NULL, 0, 'Road Reapers gear, printed 41. Worn by sensible bikers against falls and zombie attacks. Adds +2 S.D.C. damage to head butt attacks. No price printed.', 'Fear the Reaper p.41', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 gear rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM gear WHERE slug IN ('motorcycle-helmet') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~700-dead-reign-fear-the-reaper-helmet.sql');
