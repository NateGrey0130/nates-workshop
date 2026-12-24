-- Dead Reign: twelve vehicles from Endless Dead, printed 31-33 and 60.
-- 12 vehicle rows, with 2 locations and 1 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~784-dead-reign-endless-dead-vehicles.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Of the 23 vehicles printed 31-33, thirteen reprint civilian vehicles that the core
-- Dead Reign also prints (125-126) and are skipped: twelve are held under
-- heroes-unlimited or nightbane, which a dead-reign character reaches, and the
-- Sport Utility Vehicle under dead-reign. Production wins on a value difference.
-- catalog-diff --remote on 2026-12-23 over the twelve rows here: matched 0,
-- missing 12 in vehicles and in gear, every nearest name checked by hand. The ATVs
-- and the bulldozer held under rifts are different M.D.C. machines.
-- The other vehicles on the printed 60 table (staff car, jeep, truck, APC, tank,
-- helicopter, supply plane) carry no stats and are not rows.
-- Everything is S.D.C. (is_mega_damage 0). The low end of an open "+" cost is
-- stored. The semi prints a cab and a trailer: its mdc_main_body is the cab. Range
-- has no column and is in the description. Every figure was read off page renders
-- of cache p032-p034 and p061 (folios 31, 32, 33 and 60 confirmed) and agrees with
-- the text layer.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('atv-four-wheeler-quad', 'ATV/Four Wheeler/Quad', 'dead-reign', 'vehicle', NULL, '1-2 intended, 3 maximum', '80 mph (128 km)', NULL, NULL, NULL, NULL, 150, 0, 7, 5000, '$5,000+, pre-apocalypse dollars', 'Common vehicle, printed 31. Range: 250 miles (400 km). Off-road; can tow a small trailer and is harder to tip than a motorcycle. Gives the driver no protection.', 'Endless Dead p.31'),
  ('semi-truck-with-trailer', 'Semi-Truck with Trailer', 'dead-reign', 'vehicle', NULL, '2-3 intended; up to 40 more in an empty trailer, 20-30 in comfort', '100 mph (160 km)', NULL, NULL, NULL, NULL, 600, 0, 14, 200000, '$200,000+, pre-apocalypse dollars', 'Common vehicle, printed 32. Range: 400 miles (640 km). The stored S.D.C. 600 is the cab; the trailer has 250. Slow to start and stop, poor off-road. Can ram obstacles and smaller vehicles off a road, at some risk of damage to itself.', 'Endless Dead p.32'),
  ('school-bus', 'School Bus', 'dead-reign', 'vehicle', NULL, '36-48 intended, 60 maximum', '100 mph (160 km)', NULL, NULL, NULL, NULL, 500, 0, 10, 50000, '$50,000+, pre-apocalypse dollars', 'Common vehicle, printed 32-33. Range: 250 miles (400 km). High ground clearance keeps the windows out of zombie reach. Most have a rear door and at least one roof hatch.', 'Endless Dead p.32-33'),
  ('long-distance-coach-greyhound-bus', 'Long-Distance Coach/Greyhound Bus', 'dead-reign', 'vehicle', NULL, '54-60 intended, 70 maximum', '100 mph (160 km)', NULL, NULL, NULL, NULL, 600, 0, 11, 100000, '$100,000+, pre-apocalypse dollars', 'Common vehicle, printed 33. Range: 400 miles (640 km). Has a bathroom, and cargo compartments under the seats that open only from outside.', 'Endless Dead p.33'),
  ('farm-tractor', 'Farm Tractor', 'dead-reign', 'vehicle', NULL, '1-2 intended, 3-6 maximum', '45 mph (72 km)', NULL, NULL, NULL, NULL, 500, 0, 12, 35000, '$35,000+, pre-apocalypse dollars', 'Common vehicle, printed 33. Range: 50 miles (80 km). Pulls up to 35 tons on trailers; takes a dozer blade, thresher and similar tools.', 'Endless Dead p.33'),
  ('bobcat-mini-dozer', 'Bobcat/Mini-Dozer', 'dead-reign', 'vehicle', NULL, '1 intended, 2 maximum', '30 mph (48 km)', NULL, NULL, NULL, NULL, 400, 0, 11, 30000, '$30,000+, pre-apocalypse dollars', 'Construction vehicle, printed 33. Range: 20 miles (32 km). Takes many tools; the driver sits behind steel bars or plexiglass.', 'Endless Dead p.33'),
  ('bulldozer', 'Bulldozer', 'dead-reign', 'vehicle', NULL, '1 intended, 2 maximum', '30 mph (48 km)', NULL, NULL, NULL, NULL, 650, 0, 14, 45000, '$45,000+, pre-apocalypse dollars', 'Construction vehicle, printed 33. Range: 20 miles (32 km). Can push derelict cars, piled bodies and crowds of zombies aside. No blade damage is printed here.', 'Endless Dead p.33'),
  ('backhoe', 'Backhoe', 'dead-reign', 'vehicle', NULL, '1 intended, 2 maximum', '30 mph (48 km)', NULL, NULL, NULL, NULL, 500, 0, 12, 35000, '$35,000+, pre-apocalypse dollars', 'Construction vehicle, printed 33. Range: 20 miles (32 km). Digs trenches, pits and earthworks. The bucket arm can be used as a weapon; no damage is printed here.', 'Endless Dead p.33'),
  ('industrial-dump-truck', 'Industrial Dump Truck', 'dead-reign', 'vehicle', NULL, '2-3 intended, 5 maximum; up to 30 more in an empty bed, 15 in comfort', '45 mph (72 km)', NULL, NULL, NULL, NULL, 750, 0, 12, 150000, '$150,000+, pre-apocalypse dollars', 'Construction vehicle, printed 33. Range: 190 miles (304 km). Its tall tires make it almost impossible for zombies to climb aboard.', 'Endless Dead p.33'),
  ('armored-car', 'Armored Car', 'dead-reign', 'vehicle', NULL, '2-3 intended, 5 maximum; up to 8 more in an empty back, 4 in comfort', '80 mph (128 km)', NULL, NULL, NULL, NULL, 800, 0, 14, 80000, '$80,000+, pre-apocalypse dollars', 'Bank and security vehicle, printed 33. Range: 190 miles (304 km). Professionally armored; most likely already has gun ports.', 'Endless Dead p.33'),
  ('military-humvee', 'Military Humvee', 'dead-reign', 'vehicle', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 350, 0, 14, NULL, 'No price is printed', 'Military vehicle, an entry on the military base find table, printed 60. Light armor. No speed, range or passenger count is printed.', 'Endless Dead p.60'),
  ('eod-robot', 'EOD Robot', 'dead-reign', 'robot', NULL, NULL, '5 mph (8 km)', NULL, NULL, NULL, NULL, 120, 0, 12, NULL, 'No price is printed', 'Military bomb disposal robot, an entry on the military base find table, printed 60. Has a camera and an arm for handling objects and cutting wires. No range is printed.', 'Endless Dead p.60');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('semi-truck-with-trailer', 'Cab', 600, NULL, 1),
  ('semi-truck-with-trailer', 'Trailer', 250, NULL, 2);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('military-humvee', 1, 'Light or Medium Machine-Gun', NULL, 0, NULL, NULL, NULL, NULL, 'Optional, mounted on top. No damage is printed here.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 12 machines are in' AS assertion, count(*) AS got, 12 AS want
  FROM vehicles WHERE slug IN ('atv-four-wheeler-quad', 'semi-truck-with-trailer', 'school-bus', 'long-distance-coach-greyhound-bus', 'farm-tractor', 'bobcat-mini-dozer', 'bulldozer', 'backhoe', 'industrial-dump-truck', 'armored-car', 'military-humvee', 'eod-robot');
SELECT 'their 2 locations are in' AS assertion, count(*) AS got, 2 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('atv-four-wheeler-quad', 'semi-truck-with-trailer', 'school-bus', 'long-distance-coach-greyhound-bus', 'farm-tractor', 'bobcat-mini-dozer', 'bulldozer', 'backhoe', 'industrial-dump-truck', 'armored-car', 'military-humvee', 'eod-robot');
SELECT 'their 1 weapon entries are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('atv-four-wheeler-quad', 'semi-truck-with-trailer', 'school-bus', 'long-distance-coach-greyhound-bus', 'farm-tractor', 'bobcat-mini-dozer', 'bulldozer', 'backhoe', 'industrial-dump-truck', 'armored-car', 'military-humvee', 'eod-robot');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('atv-four-wheeler-quad', 'semi-truck-with-trailer', 'school-bus', 'long-distance-coach-greyhound-bus', 'farm-tractor', 'bobcat-mini-dozer', 'bulldozer', 'backhoe', 'industrial-dump-truck', 'armored-car', 'military-humvee', 'eod-robot') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~784-dead-reign-endless-dead-vehicles.sql');
