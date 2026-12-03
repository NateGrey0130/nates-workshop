-- Rifts Dimension Book 5: The Anvil Galaxy - the Lurgess environmental armor
-- 1 vehicle rows, with 4 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/add-anvil-galaxy-lurgess-armor.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
--
-- Every figure in this script was checked against a render of printed p.61
-- (Rifts Dimension Book 5: The Anvil Galaxy), not the OCR text.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('lurgess-environmental-armor', 'Lurgess Environmental Armor with Exoskeleton', 'rifts', 'power-armor', 'One Lurgess wearer.', NULL, 'Running: 150 mph (240 km). Leaping: 25 feet (7.6 m) high or across; jet assisted, 100 feet (30.5 m) high or 200 feet (61 m) across.', NULL, NULL, NULL, NULL, 400, 1, NULL, NULL, 'No price is printed. Weapons and other features (tools, jet packs and the like) can be installed at twice the normal cost.', 'The self-contained armored suit and exoskeleton the Lurgess live in. Robotic P.S. 50. Bonuses: +2 attacks/actions per melee round, +2 initiative, +1 to strike and parry, +2 to dodge. A complete environmental cell that holds raw material for food, a means of getting more food and water, and waste processing, so a Lurgess can spend a lifetime inside; the suit is typically changed once a year. The wearer is fully protected from outside pathogens and cannot spread his own contamination. A leak is little to fear until the original M.D.C. is reduced by 80 percent; at 20 percent or less the suit is in danger, and it ruptures when all M.D.C. is gone. Comes unarmed; its design is peculiar and most weapon smiths are unwilling to work on it.', 'Rifts Dimension Book 5: The Anvil Galaxy p.61');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('lurgess-environmental-armor', 'Main Body', 400, NULL, 1),
  ('lurgess-environmental-armor', 'Arms (2)', 150, 'Each.', 2),
  ('lurgess-environmental-armor', 'Legs (2)', 200, 'Each.', 3),
  ('lurgess-environmental-armor', 'Head', 250, 'A difficult target: needs a called shot at -3 to strike.', 4);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('lurgess-environmental-armor');
SELECT 'their 4 locations are in' AS assertion, count(*) AS got, 4 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('lurgess-environmental-armor');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('lurgess-environmental-armor');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('lurgess-environmental-armor') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('add-anvil-galaxy-lurgess-armor.sql');
