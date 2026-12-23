-- Dead Reign: an SUV, six aircraft and two armored vehicles, printed 125-126.
-- 9 vehicle rows, with 10 locations and 10 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~763-dead-reign-cars-aircraft.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Of the 25 vehicles printed 125-126, sixteen are held under heroes-unlimited
-- (reachable by a dead-reign character) and are skipped, production winning on
-- every value difference: Compact, Mid-Size, Full-Size, Luxury Sedan, Sports Car,
-- Mini Van, Full-Size Van, Jeep, Small Truck, both U-Haul trucks, Semi-Truck,
-- Single Engine, Twin Engine, Small Jet and M-48A3 Patton II. The other nine were
-- in no system on 2026-12-22 (catalog-diff --remote, matched 8 missing 17, the
-- missing hand-checked). The two helicopters are generic; Heroes Unlimited holds
-- only named models and a light observation type, which are different machines.
-- The semi's cargo trailer is a price ($90,000+) with no stats and is not a row.
-- Everything is S.D.C. (is_mega_damage 0). The low end of an open "+" cost is
-- stored; a cost printed without a figure is NULL with a cost_note. The balloon
-- prints no main body: its mdc_main_body is the gondola. Range has no column and
-- is in the description. Every figure was read off page renders of cache p126-p127
-- (folios 125 and 126 confirmed) and agrees with the text layer.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('sport-utility-vehicle-4-wheel-drive', 'Sport Utility Vehicle (4-Wheel Drive)', 'dead-reign', 'vehicle', NULL, NULL, '120 mph (192 km)', NULL, NULL, NULL, NULL, 310, 0, 10, 23000, '$23,000+, pre-apocalypse dollars', 'Automobiles, general stats, printed 125. Range: 200 miles (320 km). Has off-road capability: gravel roads, open fields and broken road. No crew or passenger count is printed.', 'Dead Reign p.125'),
  ('glider', 'Glider', 'dead-reign', 'vehicle', NULL, NULL, NULL, '100 mph (160 km)', NULL, NULL, NULL, 100, 0, 5, 5000, '$5,000+, pre-apocalypse dollars', 'Aircraft, printed 126. Range: effectively unlimited while there is a wind current to ride; typically 6-24 miles (9.6 to 38 km).', 'Dead Reign p.126'),
  ('autogyro-ultralight', 'Autogyro/Ultralight', 'dead-reign', 'vehicle', NULL, NULL, NULL, '120 mph (192 km)', NULL, NULL, NULL, 150, 0, 6, 7500, '$7,500+, pre-apocalypse dollars', 'Aircraft, printed 126. Range: 200 miles (320 km).', 'Dead Reign p.126'),
  ('hot-air-balloon', 'Hot-Air Balloon', 'dead-reign', 'vehicle', NULL, NULL, NULL, 'As fast as the wind moves', NULL, NULL, NULL, 100, 0, 5, 20000, '$20,000+, pre-apocalypse dollars', 'Aircraft, printed 126. Range: up to 1,000 miles (1,600 km), by the size of the fuel tanks. The stored S.D.C. 100 is the gondola; the balloon canvas has 50.', 'Dead Reign p.126'),
  ('helicopter-commercial', 'Helicopter, Commercial', 'dead-reign', 'vehicle', NULL, NULL, NULL, '300 mph (480 km)', NULL, NULL, NULL, 350, 0, 7, 320000, '$320,000+, pre-apocalypse dollars', 'Aircraft, printed 126 (the heading is misspelled Commericial). Range: 680 miles (1,088 km). The speed and range are the same as printed for the Single Engine Plane.', 'Dead Reign p.126'),
  ('helicopter-military-combat', 'Helicopter, Military Combat', 'dead-reign', 'vehicle', NULL, NULL, NULL, '125-150 mph (200 to 240 km) cruising', NULL, 'Length: 52-57 feet (15.8 to 17.3 m)', '2-4 tons basic weight', 430, 0, 10, NULL, 'Millions; no figure is printed', 'Aircraft, printed 126; general stats, not one named model. Range: 300-400 miles (480 to 640 km). Payload: varies, 1-2 tons. All armament is optional: up to two rocket pods, two mini-guns or two light, medium or heavy machine-guns, and one automatic grenade launcher.', 'Dead Reign p.126'),
  ('large-passenger-airliner-large-cargo-jet', 'Large Passenger Airliner/Large Cargo Jet', 'dead-reign', 'vehicle', NULL, NULL, NULL, '500 mph (800 km)', NULL, NULL, NULL, 2000, 0, 10, NULL, 'Not generally available', 'Aircraft, printed 126. Range: 4,000 miles (6,400 km). Needs a large commercial airfield.', 'Dead Reign p.126'),
  ('lav-25-personnel-carrier', 'LAV-25 Personnel Carrier', 'dead-reign', 'vehicle', '3', '6-10 troops', '62 mph (99.2 km) maximum', NULL, NULL, 'Length: 21 feet (6.4 m)', '12.05 tons', 600, 0, 14, 900000, '$900,000+, pre-apocalypse dollars', 'Armored military combat vehicle, printed 126. Maximum range: 410 miles (656 km). Armor stops anything under a .50 caliber machine-gun round; the underside is vulnerable to mines. Enemy fire that penetrates the A.R. has a 66% chance of doing full damage to everybody inside. Treads have 75 S.D.C. each; how many is not printed.', 'Dead Reign p.126'),
  ('m1a1-main-battle-tank', 'M1A1 Main Battle Tank', 'dead-reign', 'vehicle', '4', NULL, '30 mph (48 km) on rough terrain, 42 mph (67.2 km) on pavement', NULL, NULL, 'Length: 32 feet (9.7 m)', '67.7 tons', 1500, 0, 18, NULL, 'Not for sale; no figure is printed', 'Armored military combat vehicle, printed 126; formerly of the U.S. Marine Corps and Army. Maximum range: 289 miles (462.4 km). Armor stops pistol, rifle, light and medium machine-gun fire and shrapnel; vulnerable to mines, antitank rockets and heavy machine-guns. Treads have 300 S.D.C. each.', 'Dead Reign p.126');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('hot-air-balloon', 'Gondola', 100, NULL, 1),
  ('hot-air-balloon', 'Balloon Canvas', 50, NULL, 2),
  ('helicopter-military-combat', 'Main Body', 430, NULL, 1),
  ('helicopter-military-combat', 'Tail', 250, NULL, 2),
  ('helicopter-military-combat', 'Rotor', 180, NULL, 3),
  ('lav-25-personnel-carrier', 'Main Body', 600, NULL, 1),
  ('lav-25-personnel-carrier', 'Treads', 75, 'Each; the number of treads is not printed.', 2),
  ('m1a1-main-battle-tank', 'Main Body', 1500, NULL, 1),
  ('m1a1-main-battle-tank', 'Main Gun', 300, NULL, 2),
  ('m1a1-main-battle-tank', 'Treads (2)', 300, 'Each.', 3);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('helicopter-military-combat', 1, '2.75 inch Rocket Pods (up to 2)', '1D6x10 per rocket, 8 foot (2.4 m) blast radius', 0, NULL, NULL, NULL, NULL, 'Optional.'),
  ('helicopter-military-combat', 2, 'Mini-Guns (2)', '2D4x10 per ten round burst', 0, NULL, NULL, '500 rounds', NULL, 'Optional; instead of the two machine-guns.'),
  ('helicopter-military-combat', 3, 'Light, Medium or Heavy Machine-Guns (2)', NULL, 0, NULL, NULL, NULL, NULL, 'Optional; instead of the two mini-guns. No damage is printed here.'),
  ('helicopter-military-combat', 4, '40mm Mark-19 Automatic Grenade Launcher', '1D4x10 per grenade, 6 foot (1.8 m) blast radius', 0, NULL, NULL, NULL, NULL, 'Optional.'),
  ('lav-25-personnel-carrier', 1, '30mm Chain Gun', NULL, 0, NULL, NULL, NULL, NULL, 'No damage is printed.'),
  ('lav-25-personnel-carrier', 2, '7.62 Light Machine-Gun', NULL, 0, NULL, NULL, NULL, NULL, 'No damage is printed.'),
  ('lav-25-personnel-carrier', 3, 'Multi-Round Grenade Launcher (Smoke)', NULL, 0, NULL, NULL, NULL, NULL, 'Smoke grenades.'),
  ('m1a1-main-battle-tank', 1, '120mm Gun', '2D4x100 per blast, 20 foot (6.1 m) blast radius', 0, '4,000 feet (1,219 m)', 'Four shots per melee, with one action needed to reload after each shot', '50 rounds', NULL, 'The main gun.'),
  ('m1a1-main-battle-tank', 2, '.50 Caliber Machine-Gun', NULL, 0, NULL, 'As per gunner', NULL, NULL, 'No damage is printed here.'),
  ('m1a1-main-battle-tank', 3, '.30 Caliber Machine-Gun', NULL, 0, NULL, 'As per gunner', NULL, NULL, 'No damage is printed here.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 9 machines are in' AS assertion, count(*) AS got, 9 AS want
  FROM vehicles WHERE slug IN ('sport-utility-vehicle-4-wheel-drive', 'glider', 'autogyro-ultralight', 'hot-air-balloon', 'helicopter-commercial', 'helicopter-military-combat', 'large-passenger-airliner-large-cargo-jet', 'lav-25-personnel-carrier', 'm1a1-main-battle-tank');
SELECT 'their 10 locations are in' AS assertion, count(*) AS got, 10 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('sport-utility-vehicle-4-wheel-drive', 'glider', 'autogyro-ultralight', 'hot-air-balloon', 'helicopter-commercial', 'helicopter-military-combat', 'large-passenger-airliner-large-cargo-jet', 'lav-25-personnel-carrier', 'm1a1-main-battle-tank');
SELECT 'their 10 weapon entries are in' AS assertion, count(*) AS got, 10 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('sport-utility-vehicle-4-wheel-drive', 'glider', 'autogyro-ultralight', 'hot-air-balloon', 'helicopter-commercial', 'helicopter-military-combat', 'large-passenger-airliner-large-cargo-jet', 'lav-25-personnel-carrier', 'm1a1-main-battle-tank');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('sport-utility-vehicle-4-wheel-drive', 'glider', 'autogyro-ultralight', 'hot-air-balloon', 'helicopter-commercial', 'helicopter-military-combat', 'large-passenger-airliner-large-cargo-jet', 'lav-25-personnel-carrier', 'm1a1-main-battle-tank') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~763-dead-reign-cars-aircraft.sql');
