-- Rifts Dimension Book 7: Megaverse Builder - the Teleport Self spell (p.47)
-- 1 spells row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~415-megaverse-builder-teleport-self.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO spells (name, level, ppe, ppe_note, variant_note, source, source_book, system, range, duration, damage, saving_throw, area_of_effect, casting_time, description, same_spell_as, tradition, ppe_permanent) VALUES
  ('Teleport Self', 10, 120, NULL, NULL, 'import', 'Rifts Dimension Book 7: Megaverse Builder p.47', 'rifts', '5 miles (8 km) per level of experience, or line of sight', 'Instant', NULL, 'None', NULL, NULL, 'Works exactly as Teleport: Superior, with the same chances of success, except that the caster can take only himself plus 50 lbs (22.5 kg) and another 5 lbs (2.25 kg) per level of experience. An old spell restored for the Shifter and Temporal Magic O.C.C.s; Heroes Unlimited''s G.M.''s Guide printed it as Teleport. (Rifts Dimension Book 7: Megaverse Builder p.47)', NULL, NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 spells rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM spells WHERE name IN ('Teleport Self') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~415-megaverse-builder-teleport-self.sql');
