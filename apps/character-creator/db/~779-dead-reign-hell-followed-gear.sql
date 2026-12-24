-- Dead Reign Sourcebook 6: Hell Followed, the masked lunatics' gear (printed 55-78, 133): the lines production does not hold
-- 4 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~779-dead-reign-hell-followed-gear.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Figures read off the cache and checked against renders of printed 55, 68 and 78.
-- Diffed against production 2026-12-23 (catalog-diff --remote and by-name reads).
-- Skipped as held for the same thing under dead-reign, heroes-unlimited or
-- nightbane (production wins; this book's figure is given where it differs):
-- - 9mm pistol: held as Medium to Heavy Handgun (2D6 for .38 to 9mm) and the HU
--   and Nightbane 9mm models. Printed here 5D6 (55), 3D6+6 or 5D6+3 a burst of
--   three (68), 2D6+6 (71).
-- - Automatic pistol 4D6 (66): Earth-Type Automatic Pistol, the same.
-- - Point-Blank vest A.R. 11, S.D.C. 70 (58, 78, 133): Point Blank Vest, A.R. 10.
-- - Bulletproof vest A.R. 10, S.D.C. 50 (60, 65, 71): Armor Vest, the same.
-- - Motorcycle helmet, riot armor, chainsaw, aluminum and composite bats, pocket
--   knife, machete (heavy knife or machete 1D6, 66): held, the same.
-- - Wood bat 2D4 (65): Baseball Bat, Wood, 1D8.
-- - Large shovel 2D4 or 1D8 (68): Shovel, 1-6, as the core book's was skipped.
-- - Survival knife 2D4 (68, 71, 78, 133): Knife: Survival, which holds no damage.
-- - Police baton 2D4 (71): the two nightsticks, 1D4 and 1D6.
-- - Brass knuckles +1D4 to a punch (73, 75): Brass Knuckles, 1D6.
-- - Road flares, one point (28): Hand-Held Flares, the same.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('pitchfork', 'Pitchfork', 'dead-reign', 'weapon', NULL, NULL, NULL, '3D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Farm tool used as a forked weapon (W.P. Forked), with either the tines or the blunt end; the one described has a 6 ft (1.8 m) handle (printed 58). No price printed.', 'Hell Followed p.55', NULL),
  ('switchblade', 'Switchblade', 'dead-reign', 'weapon', NULL, NULL, NULL, '1D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Folding knife carried in a pocket or boot. The same damage is printed on 55, 73 and 75. No price printed.', 'Hell Followed p.55', NULL),
  ('10mm-pistol', '10mm Pistol', 'dead-reign', 'weapon', NULL, NULL, NULL, '4D6 single shot; 6D6+3 three-shot burst', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Handgun firing single shots or bursts of three. No price, range or magazine size printed here; the core book prints the 10mm cartridge at the same 4D6.', 'Hell Followed p.78', NULL),
  ('padded-leather-jacket', 'Leather Jacket, Padded and Reinforced', 'dead-reign', 'armor', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 10, 12, NULL, 0, 'Leather jacket with extra padding and reinforcement. No price printed.', 'Hell Followed p.68', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 4 gear rows are in' AS assertion, count(*) AS got, 4 AS want
  FROM gear WHERE slug IN ('pitchfork', 'switchblade', '10mm-pistol', 'padded-leather-jacket') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~779-dead-reign-hell-followed-gear.sql');
