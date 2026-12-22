-- Dead Reign Sourcebook 5: Graveyard Earth, the claw hammer (printed 56)
-- 1 gear row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~744-dead-reign-graveyard-earth-gear.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('claw-hammer-dr', 'Claw Hammer', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Standard claw hammer, a tool usable as a blunt weapon. One of the 20 items of Brad Ashley''s field kit, printed 56; no weight or price printed for it. Common: 90% of homes have one.', 'Graveyard Earth p.56', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 gear rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM gear WHERE slug IN ('claw-hammer-dr') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~744-dead-reign-graveyard-earth-gear.sql');
