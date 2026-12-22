-- Civilization Gone: the small weapons the book prints with damage (printed 20-21, 53-55) that no reachable row holds
-- 7 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~689-dead-reign-civilization-gone-weapons.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- The book prints 9 weapon entries. Skipped, because a row a dead-reign
-- character reaches (heroes-unlimited or nightbane) holds the same thing
-- (production --remote, 2026-12-21):
--   Brass knuckles (p.20, +1D6 to punch): Brass Knuckles, HU p.211 and Nightbane p.222, 1D6.
--   Sap gloves (p.20-21, weighted padded gloves, +2 damage to punch): Slap Glove,
--     HU p.211 and Nightbane p.222, lead-weighted gloves, +2 to damage.
--   Machete or short sword (p.55, 1D6): Machete, HU p.218 and Nightbane p.228, 1D6;
--     Short Sword, HU p.193-194 and Nightbane p.205, 1-6.
-- Written as dead-reign rows although a rifts row holds the name, because rifts
-- gear is not reached from dead-reign: Pocket Knife (Rifts UE, 1D4 S.D.C.).
-- "Cricket bat or medium crowbar" is one printed find, written as two rows.
-- No entry prints a price, weight, A.R. or S.D.C.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('large-pocket-knife', 'Large Pocket Knife', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Pocket knife with a six inch blade. Found in a derelict home (101 Random Structure Searches, 09%). No price printed.', 'Civilization Gone p.53', NULL),
  ('sword-cane', 'Sword Cane', 'dead-reign', 'weapon', NULL, NULL, NULL, '2D4', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Blade concealed in a walking cane. Found in a derelict home (101 Random Structure Searches, 32%). No price printed.', 'Civilization Gone p.54', NULL),
  ('heavy-walking-stick', 'Heavy Walking Stick', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A heavy walking stick that can be used as a club. Found in a derelict home (101 Random Structure Searches, 32%). No price printed.', 'Civilization Gone p.54', NULL),
  ('cricket-bat', 'Cricket Bat', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D8', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Used as a club; the book prints it with the medium crowbar as one find, both 1D8 S.D.C. Found in a derelict home (101 Random Structure Searches, 47%). No price printed.', 'Civilization Gone p.54', NULL),
  ('medium-crowbar', 'Medium Crowbar', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D8', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Used as a club; the book prints it with the cricket bat as one find, both 1D8 S.D.C. Found in a derelict home (101 Random Structure Searches, 47%). No price printed.', 'Civilization Gone p.54', NULL),
  ('ball-peen-hammer', 'Ball-Peen Hammer', 'dead-reign', 'weapon', NULL, NULL, NULL, '2D4', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Found in a derelict home with a six foot ladder and duct tape (101 Random Structure Searches, 75%). No price printed.', 'Civilization Gone p.54-55', NULL),
  ('pocket-knife-dr', 'Pocket Knife', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D4', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Pocket knife with a three inch blade. Found in a derelict home (101 Random Structure Searches, 84%). No price printed.', 'Civilization Gone p.55', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 7 gear rows are in' AS assertion, count(*) AS got, 7 AS want
  FROM gear WHERE slug IN ('large-pocket-knife', 'sword-cane', 'heavy-walking-stick', 'cricket-bat', 'medium-crowbar', 'ball-peen-hammer', 'pocket-knife-dr') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~689-dead-reign-civilization-gone-weapons.sql');
