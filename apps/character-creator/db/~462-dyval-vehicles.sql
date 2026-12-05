-- Rifts Dimension Book 11: Dyval - Hell Unleashed, the Screaming Fire Chariot (printed 202)
-- 1 vehicle rows, with 3 locations and 1 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~462-dyval-vehicles.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('screaming-fire-chariot', 'Screaming Fire Chariot', 'rifts', 'vehicle', 'A simple 1-4 man chariot.', 'Included in the 1-4 crew.', 'Double the speed of the creature pulling it; its magic also reduces the steed''s fatigue, in effect doubling its range.', 'Double the flying speed of the creature pulling it (a pair of Infernal Sprites is most common); kept aloft by magic, it drops gently to the ground if the steeds are killed.', NULL, 'Varies with the steed and owner; most are 15 feet (4.6 m) tall, 15 feet (4.6 m) wide and 18 feet (5.5 m) long.', '1,000 pounds (450 kg).', 300, 1, NULL, 1000000, 'Exclusive to Dyval troops; would easily sell in the outside world for 1-3 million credits without the lightning quivers or War Steeds, triple or more with them.', 'A Deevil war chariot for those too large to ride an Infernal Sprite or who like to show off, harnessed to almost any beast of burden and pulled over the ground, across boiling lava or through the air depending on the War Steed. Aloft, its wheels are wreathed in fire like a manned comet, and an eerie scream sounds as it passes. Used only by cavalry troops and high-ranking infernals, and a growing favourite of the Beasts and of Supreme Lord Sahtalus''s minions in Grim Mortis. On S.D.C. worlds: main body 300 S.D.C., 60 S.D.C. per wheel, all parts A.R. 14.', 'Rifts Dimension Book 11: Dyval - Hell Unleashed p.202');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('screaming-fire-chariot', 'Main Body', 300, 'destroying it destroys the chariot; 300 S.D.C. on S.D.C. worlds, A.R. 14', 1),
  ('screaming-fire-chariot', 'Wheels (2)', 100, 'each; 60 S.D.C. each on S.D.C. worlds, A.R. 14', 2),
  ('screaming-fire-chariot', 'Harness and Reins', 15, NULL, 3);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('screaming-fire-chariot', 1, 'Lightning Bolts (magic lightning javelins)', '5D6 M.D. each (S.D.C. in S.D.C. environments)', 1, '2000 feet (610 m)', 'Must be thrown; each toss counts as one melee attack', '24 Lightning Bolts: a quiver of 12 magic lightning javelins mounted on either side of the chariot', NULL, 'Primary purpose: assault.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('screaming-fire-chariot');
SELECT 'their 3 locations are in' AS assertion, count(*) AS got, 3 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('screaming-fire-chariot');
SELECT 'their 1 weapon entries are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('screaming-fire-chariot');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('screaming-fire-chariot') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~462-dyval-vehicles.sql');
