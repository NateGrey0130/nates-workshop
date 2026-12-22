-- Dead Reign: the bicycle, the skateboard and three street bikes, printed 121-122.
-- 5 vehicle rows, with 8 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~755-dead-reign-two-wheelers-a.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Production held none of these 5 names in vehicles, nor these slugs, on
-- 2026-12-22 (catalog-diff --remote, matched 0 missing 5). Near rows read and
-- different: the Heroes Unlimited and Nightbane Motorcycle - Light, Medium and
-- Heavy are generic classes, not these named models; the two Dinosaur Swamp
-- bicycles and gear's Bicycle (basic) are rifts rows, which a dead-reign
-- character does not reach. The Average Horse (printed 121) is not a two-wheeler
-- and is not here; gear's Riding Horse (system both) is held.
-- Everything is S.D.C. (is_mega_damage 0). A range stores its low end (bicycle
-- S.D.C. 40-70, both costs). The motorcycles print no A.R., so ar is NULL, and no
-- range, so the printed mpg and tank are in the description, not a product of
-- them. Every figure was read off page renders of cache p122-p123 (folios 121 and
-- 122 confirmed) and agrees with the text layer.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('bicycle', 'Bicycle', 'dead-reign', 'vehicle', 'Rider', NULL, NULL, NULL, NULL, NULL, NULL, 40, 0, 7, 60, '$60-$450', 'Bicycles, printed 121. Needs no fuel, is silent and can be carried by hand; an all-purpose bike handles streets, dirt roads, gravel, grass and wilderness, while a racing bike is fragile and suits paved roads. Main body S.D.C. is 40-70 by the type of bicycle; the low end is stored. No speed is printed.', 'Dead Reign p.121'),
  ('skateboard', 'Skateboard', 'dead-reign', 'vehicle', 'Rider', NULL, 'Three times the rider''s running speed', NULL, NULL, NULL, NULL, 25, 0, 6, 150, '$150-$300 for a quality board', 'Skateboards, printed 121. Fairly quiet, light, portable and easy to maintain; highly maneuverable for a skilled rider.', 'Dead Reign p.121'),
  ('suzuki-hayabusa', 'Suzuki Hayabusa', 'dead-reign', 'vehicle', 'One', 'One', '198 mph (317 km)', NULL, NULL, NULL, '500-700 lbs (225-315 kg), the range printed for all street bikes', 150, 0, NULL, 12000, '$12,000, pre-apocalypse dollars', 'Sport bike, printed 122. Manufacturer: Suzuki Motorcycle Company. Fuel economy: 40 mpg (64 km). Fuel tank: 5.5 gallons (20.8 liters). Bonuses: +15% to high speed maneuvering, +5 to stunt riding (printed without a percent sign; -5% with a passenger), +5% on stability rolls. Cargo: 200 lbs (90 kg) in addition to the driver without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit. No A.R. is printed.', 'Dead Reign p.122'),
  ('kawasaki-ninja-650r', 'Kawasaki Ninja 650R', 'dead-reign', 'vehicle', 'One', 'One', '140 mph (224 km)', NULL, NULL, NULL, '500-700 lbs (225-315 kg), the range printed for all street bikes', 125, 0, NULL, 8000, '$8,000, pre-apocalypse dollars', 'Sport bike, printed 122. Manufacturer: Kawasaki Motors Corporation. Fuel economy: 55 mpg (88 km). Fuel tank: 4.1 gallons (15.5 liters). Bonuses: +10% to high speed maneuvering, +10% to stunt riding (-5% with a passenger). Cargo: 200 lbs (90 kg) in addition to the driver without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit. No A.R. is printed.', 'Dead Reign p.122'),
  ('buell-1125r', 'Buell 1125R', 'dead-reign', 'vehicle', 'One', 'One', '170 mph (272 km)', NULL, NULL, NULL, '500-700 lbs (225-315 kg), the range printed for all street bikes', 200, 0, NULL, 12000, '$12,000, pre-apocalypse dollars', 'Sport bike, printed 122. Manufacturer: Buell Motorcycles U.S.A. Fuel economy: 40 mpg (64 km). Fuel tank: 5.3 gallons (20 liters). Bonuses: +10% to high speed maneuvering, +5 to stunt riding (printed without a percent sign), +5% on stability rolls. Cargo: 350 lbs (157.5 kg) in addition to the driver without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit. No A.R. is printed.', 'Dead Reign p.122');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('bicycle', 'Tires (2)', 6, 'Each.', 1),
  ('bicycle', 'Main Body', 40, '40-70 by the type of bicycle; the low end is stored.', 2),
  ('suzuki-hayabusa', 'Tires (2)', 20, 'Each.', 1),
  ('suzuki-hayabusa', 'Main Body', 150, NULL, 2),
  ('kawasaki-ninja-650r', 'Tires (2)', 18, 'Each.', 1),
  ('kawasaki-ninja-650r', 'Main Body', 125, NULL, 2),
  ('buell-1125r', 'Tires (2)', 22, 'Each.', 1),
  ('buell-1125r', 'Main Body', 200, NULL, 2);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 machines are in' AS assertion, count(*) AS got, 5 AS want
  FROM vehicles WHERE slug IN ('bicycle', 'skateboard', 'suzuki-hayabusa', 'kawasaki-ninja-650r', 'buell-1125r');
SELECT 'their 8 locations are in' AS assertion, count(*) AS got, 8 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('bicycle', 'skateboard', 'suzuki-hayabusa', 'kawasaki-ninja-650r', 'buell-1125r');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('bicycle', 'skateboard', 'suzuki-hayabusa', 'kawasaki-ninja-650r', 'buell-1125r');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('bicycle', 'skateboard', 'suzuki-hayabusa', 'kawasaki-ninja-650r', 'buell-1125r') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~755-dead-reign-two-wheelers-a.sql');
