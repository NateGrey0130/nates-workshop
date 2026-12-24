-- Dead Reign p.80: the Scrounger's armor-plated leather jacket
-- 1 gear row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/add-dead-reign-armor-plated-jacket.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('armor-plated-leather-jacket', 'Armor-Plated Leather Jacket', 'dead-reign', 'armor', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 11, 40, NULL, 0, 'Leather jacket with ceramic, plastic or metal plates on the forearms, elbows and shoulders. Scrounger starting gear. No price printed.', 'Dead Reign p.80', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 gear rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM gear WHERE slug IN ('armor-plated-leather-jacket') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('add-dead-reign-armor-plated-jacket.sql');
