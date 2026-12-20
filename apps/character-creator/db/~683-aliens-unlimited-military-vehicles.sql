-- Aliens Unlimited: the six military vehicles and VTOL aircraft, printed 200-201.
-- 6 vehicle rows, with 0 locations and 8 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~683-aliens-unlimited-military-vehicles.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- -- Production held none of these names in vehicles or gear, bare or with Galactic
-- -- in front, on 2026-12-20 (catalog-diff --remote; nearest were different machines
-- -- such as the Maniple IFV APC, Small Jet and Hailstorm Medium Hover Tank, and the
-- -- hand-held Atorian Sonic Cannon in gear). The Atorian tank keeps its printed,
-- -- maker-named name; the book names no maker for the other five, so each takes
-- -- Galactic in front, as ruled for this book's generic items. The book's
-- -- "Typical Energy Weapon Tanks" is stored as one row, Galactic Energy Weapon Tank.
-- -- The Fan Jet and Gyrocopter print just above the Military Vehicles heading; the
-- -- civilian row left them to this one. The two-man Fan Jet (identical stats) is
-- -- carried in the one-man row's cost_note. Everything is S.D.C. (is_mega_damage 0),
-- -- no locations are printed, costs are galactic credits. Weapon damage the book does
-- -- not print (the Rotor-Jet's missiles and blaster) is left NULL and said so.
-- -- Figures read off the text layer of cache p201-p202 and checked against a render
-- -- of both pages (folio 200 confirmed on p201).

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('galactic-military-hover-apc', 'Galactic Military Hover APC', 'heroes-unlimited', 'vehicle', NULL, '12 to 18 troops', '120 mph (192 km); hovers 3 to 12 ft (0.9 to 3.7 m) above the ground', NULL, NULL, NULL, NULL, 900, 0, 16, 450000, 'galactic credits', 'MILITARY VEHICLES, printed 200. An armored hover personnel carrier found in armed forces across the galaxy. Range: 850 miles (1360 km). The weapons listed are its normal fit. The book names no maker; Galactic is this catalog''s prefix for the book''s generic items.', 'Aliens Unlimited p.200'),
  ('galactic-one-man-fan-jet', 'Galactic One-Man Fan Jet (VTOL)', 'heroes-unlimited', 'vehicle', 'Pilot', 'None; one can ride in the pilot''s lap at -10% to piloting rolls', NULL, '300 mph (480 km); can fly as low as 20 ft (6.1 m) above the ground', NULL, NULL, NULL, 275, 0, 9, 150000, 'galactic credits and up; a two-man model with identical stats costs 200,000', 'Printed 200, in the flight items before the Military Vehicles heading. A small VTOL aircraft driven by a large rear-mounted fan propeller and small jet thrusters, with a one-seat cockpit. Bonuses: +2 to dodge below 200 mph (320 km), +3 when going faster. Range: 900 miles (1440 km). Unarmed as printed. The book names no maker.', 'Aliens Unlimited p.200'),
  ('galactic-one-man-gyrocopter', 'Galactic One-Man Gyrocopter (VTOL)', 'heroes-unlimited', 'vehicle', 'Pilot', NULL, NULL, '180 mph (288 km); full flight and hover', NULL, NULL, NULL, 140, 0, 6, 90000, 'galactic credits and up', 'Printed 200, in the flight items before the Military Vehicles heading. A minimal one-seat helicopter, little more than a seat, a motor and a stabilizing tail, used for patrol, observation and transport, favoured where open or solid ground is scarce. Bonus: +1 to dodge. Range: 750 miles (1200 km). Unarmed as printed. The book names no maker.', 'Aliens Unlimited p.200'),
  ('galactic-assault-rotor-jet', 'Galactic Assault Rotor-Jet', 'heroes-unlimited', 'vehicle', NULL, NULL, NULL, 'Helicopter flight, hover and VTOL with rotors extended; at 200 mph (320 km) the jets engage, up to Mach 2 (1,340 mph/2144 km)', NULL, NULL, NULL, 700, 0, 14, 750000, 'galactic credits and up', 'MILITARY VEHICLES, printed 201. A full-sized combat aircraft combining a fighter jet and an assault helicopter; in jet configuration the rotors fold back and retract against the body. Bonuses: +2 to dodge in chopper mode, +3 in jet mode. Range: 2,500 miles (4000 km). The weapons listed are the common fit; the book prints no damage for any of them. The book names no maker.', 'Aliens Unlimited p.201'),
  ('atorian-sonic-hover-tank', 'Atorian Sonic Hover Tank', 'heroes-unlimited', 'vehicle', NULL, NULL, '100 mph (160 km); hovers 3 to 12 ft (0.9 to 3.7 m) above the ground', NULL, NULL, NULL, NULL, 2000, 0, 18, 50000000, 'galactic credits; never available on the open market', 'MILITARY VEHICLES, printed 201. A heavily armored Atorian hover tank mounting a vehicle-sized Atorian sonic cannon. Bonuses: +1 to dodge, +2 to strike. Tank travel range: 400 miles (640 km).', 'Aliens Unlimited p.201'),
  ('galactic-energy-weapon-tank', 'Galactic Energy Weapon Tank', 'heroes-unlimited', 'vehicle', NULL, NULL, '60 mph (96 km); 50% faster if a hover tank', NULL, NULL, NULL, NULL, 1700, 0, 17, 20000000, 'galactic credits, average; not usually available on the open market', 'MILITARY VEHICLES, printed 201, where it is printed as Typical Energy Weapon Tanks: a battlefield tank with one energy cannon and mini-missiles, tracked or hover. Bonuses: +1 to dodge, +1 to strike. Tank travel range: 300 miles (480 km). The book names no maker.', 'Aliens Unlimited p.201');

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('galactic-military-hover-apc', 1, 'Field Pulse Laser', '1D4x10 per blast, or 2D8x10 for a pulse', 0, NULL, NULL, NULL, NULL, 'A field version of the pulse laser; the book prints no range or payload.'),
  ('galactic-military-hover-apc', 2, 'Short-Range Fragmentation Missiles', '2D6x10', 0, NULL, NULL, NULL, NULL, 'Commonly mounted on the wings; the book prints no count or range.'),
  ('galactic-assault-rotor-jet', 1, 'Mini-Missiles', NULL, 0, NULL, NULL, 'Up to 10', NULL, 'Carried with or instead of the conventional missiles; damage not printed.'),
  ('galactic-assault-rotor-jet', 2, 'Conventional Missiles', NULL, 0, NULL, NULL, '4', NULL, 'Carried with or instead of the mini-missiles; damage not printed.'),
  ('galactic-assault-rotor-jet', 3, 'Nose Energy Blaster', NULL, 0, NULL, NULL, NULL, NULL, 'Usually a laser, ion or plasma blaster; damage not printed.'),
  ('atorian-sonic-hover-tank', 1, 'Atorian Sonic Cannon (Vehicle-Sized)', '2D6x10', 0, 'One mile (1.6 km)', NULL, NULL, NULL, 'Has the hand weapon''s normal effects (the Atorian Sonic Cannon''s own entry); anyone within 45 ft (13.7 m) of the impact takes 4D6 from shock waves.'),
  ('galactic-energy-weapon-tank', 1, 'Energy Cannon', 'Laser 2D6x10, ion 1D4x100 or particle beam 1D6x100', 0, 'One mile (1.6 km)', NULL, 'One cannon, of one of the three kinds', NULL, NULL),
  ('galactic-energy-weapon-tank', 2, 'Mini-Missiles', '1D4x10 each', 0, NULL, NULL, '6 to 12', NULL, 'The book prints no range for them.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 6 machines are in' AS assertion, count(*) AS got, 6 AS want
  FROM vehicles WHERE slug IN ('galactic-military-hover-apc', 'galactic-one-man-fan-jet', 'galactic-one-man-gyrocopter', 'galactic-assault-rotor-jet', 'atorian-sonic-hover-tank', 'galactic-energy-weapon-tank');
SELECT 'their 0 locations are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('galactic-military-hover-apc', 'galactic-one-man-fan-jet', 'galactic-one-man-gyrocopter', 'galactic-assault-rotor-jet', 'atorian-sonic-hover-tank', 'galactic-energy-weapon-tank');
SELECT 'their 8 weapon entries are in' AS assertion, count(*) AS got, 8 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('galactic-military-hover-apc', 'galactic-one-man-fan-jet', 'galactic-one-man-gyrocopter', 'galactic-assault-rotor-jet', 'atorian-sonic-hover-tank', 'galactic-energy-weapon-tank');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('galactic-military-hover-apc', 'galactic-one-man-fan-jet', 'galactic-one-man-gyrocopter', 'galactic-assault-rotor-jet', 'atorian-sonic-hover-tank', 'galactic-energy-weapon-tank') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~683-aliens-unlimited-military-vehicles.sql');
