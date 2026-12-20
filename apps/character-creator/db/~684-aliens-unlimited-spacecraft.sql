-- Aliens Unlimited: the six spacecraft packages, printed 202-203.
-- 6 vehicle rows, with 4 locations and 25 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~684-aliens-unlimited-spacecraft.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Production held none of these names in vehicles or gear, bare or with Galactic
-- in front, on 2026-12-20 (catalog-diff --remote; nearest were different machines
-- such as the CAF Assault Shuttle and XS-400 Escort Battleship). The book names no
-- maker for any of the six, and production's shuttles and battleships are
-- maker-named Rifts rows, so each takes Galactic in front, as ruled for this book's
-- generic items. Everything is S.D.C. (is_mega_damage 0) and costs are galactic
-- credits. Space speed is stored in speed_air, as the Rifts ships store it.
-- Weapon damage and range come from the book's general spacecraft weapon ratings
-- (printed 202), which are not stored as rows of their own; missile damage is not
-- printed with the packages and is left NULL and said so. Each ship's turret is a
-- location carrying the turret's printed S.D.C. and A.R.; the A.R. is repeated in
-- the ship's description, because vehicle_locations has no A.R. column and the
-- Codex and the sheet show mdc_note only where mdc is NULL (BOOK-INGEST-AUDIT
-- F177). The Cargo Shuttle runs
-- from 202 onto 203 and cites 202. Figures read off the text layer of cache
-- p203-p204 and checked against a render of both pages (folio 202 confirmed on
-- p203).

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('galactic-shuttle', 'Galactic Shuttle', 'heroes-unlimited', 'ship', 'Two', 'Up to 8 reserve crew members, support personnel or passengers', NULL, 'Factor 0.5 in space (half the speed of light); transatmospheric, Mach 1 in an atmosphere', NULL, 'Length: 120 feet (37 m)', '110 tons (99 metric tons)', 1650, 0, 10, 1000000, 'galactic credits (one million CR)', 'SPACECRAFT, printed 202: a production line package. Drive: Photon/Fission. Advanced travel systems: two sleep modules. Cargo space: 6,000 cubic feet (170 cubic meters), a 10x10x60 foot (3x3x18 m) area. Unarmed. The book defers spacecraft construction rules to the Galaxy Guide and names no maker; Galactic is this catalog''s prefix for the book''s generic items.', 'Aliens Unlimited p.202'),
  ('galactic-cargo-shuttle', 'Galactic Cargo Shuttle', 'heroes-unlimited', 'ship', 'Four; a support crew of eight is common', NULL, NULL, 'Factor 1 in space (the speed of light); not transatmospheric', NULL, 'Length: 700 feet (213 m)', '650 tons (585 metric tons)', 5000, 0, 10, 27000000, 'galactic credits (27 million CR)', 'SPACECRAFT, printed 202-203: a production line package. Drive: Metallic Hydrogen. Advanced travel systems: four sleep modules, point-to-point generators, and gateway codes and beacons. No armor, unarmed. Cargo space: 100,000 tons (90,000 metric tons), 25,000 (22,500) per bay. Over 500 tons, so by the book''s spacecraft rules it cannot dodge in the normal sense: it maneuvers and takes half damage on a successful dodge. The book names no maker.', 'Aliens Unlimited p.202'),
  ('galactic-space-fighter-craft', 'Galactic Space Fighter Craft', 'heroes-unlimited', 'ship', 'One', NULL, NULL, 'FTL Factor 2 in space (twice the speed of light); not transatmospheric', NULL, 'Length: 20 feet (6 m)', '16 tons (14,400 kg)', 480, 0, 15, 1000000, 'galactic credits (one million CR); a military package, sold only to government-authorized clients and military allies, or on the black market for 25% to 50% more', 'SPACECRAFT, printed 203: a production line package, and the fighter the book''s assault craft and battleship carry. Drive: Ion/Fission. No advanced travel systems. Cargo space: 24 cubic feet (0.68 cubic meters), a 4x2x3 foot (1.2x0.6x0.9 m) area. Its two light laser weapons sit in light armored turrets of A.R. 12 and 100 S.D.C. each. The book names no maker.', 'Aliens Unlimited p.203'),
  ('galactic-medium-assault-craft', 'Galactic Medium Assault Craft', 'heroes-unlimited', 'ship', 'Five command personnel and 10 gunners', '72 additional troops or personnel', NULL, 'FTL Factor 4 in space; not transatmospheric', NULL, 'Length: 360 feet (110 m)', '380 tons (171 metric tons)', 10440, 0, 17, 65000000, 'galactic credits (65 million CR); a military package, sold only to government-authorized clients and military allies, or on the black market for 25% to 50% more', 'SPACECRAFT, printed 203: a military package. Drive: Nuclear Fusion. Advanced travel systems: stasis for 24, gateway codes and beacons, point-to-point generators. Every weapon sits in a light armored turret (A.R. 12, 100 S.D.C. each). Weapon damage and range are the book''s general spacecraft ratings (printed 202); it prints no damage for the missiles here. The book names no maker; its metric mass is as printed.', 'Aliens Unlimited p.203'),
  ('galactic-heavy-assault-craft', 'Galactic Heavy Assault Craft', 'heroes-unlimited', 'ship', '17 command personnel, 80 combat personnel and 128 others', NULL, NULL, 'FTL Factor 6 in space; not transatmospheric', NULL, 'Length: 625 feet (191 m)', '700 tons (630 metric tons)', 18500, 0, 15, 90000000, 'galactic credits (90 million CR); a military package, sold only to government-authorized clients and military allies, or on the black market for 25% to 50% more', 'SPACECRAFT, printed 203: a military package. Drive: Nuclear Fusion. Advanced travel systems: Bio-Chem stasis for 200, gateway codes and beacon, point-to-point generators. Every weapon sits in a medium armored turret (A.R. 13, 200 S.D.C. each). Also carries 10 fighters (the Galactic Space Fighter Craft) and 4 satellites: unmanned fighters with 4 light weapons and an anti-ship weapon. Weapon damage and range are the book''s general spacecraft ratings (printed 202); it prints no damage for the missiles here. Over 500 tons, so it cannot dodge in the normal sense: it maneuvers and takes half damage on a successful dodge. The book names no maker.', 'Aliens Unlimited p.203'),
  ('galactic-battleship', 'Galactic Battleship', 'heroes-unlimited', 'ship', '30 command personnel, 275 combat personnel and 100 others', NULL, NULL, 'Factor 12 in space; not transatmospheric', NULL, 'Length: 1,000 feet (305 m)', '1,200 tons (1,080 metric tons)', 42000, 0, 17, 200000000, 'galactic credits (200 million CR); a military package, sold only to government-authorized clients and military allies, or on the black market for 25% to 50% more', 'SPACECRAFT, printed 203: a production line package. Drive: Nuclear Fusion. Advanced travel systems: stasis for 300, gateway codes and beacon, point-to-point generators. Every weapon sits in a heavy armored turret (A.R. 15, 300 S.D.C. each). Also carries 50 fighters (the Galactic Space Fighter Craft) and 6 satellites: unmanned fighters adding one anti-ship weapon and a rack of 12 short-range missiles. Cargo: the crew''s belongings, ammunition, supplies and parts, plus 20,000 cubic feet (566 cubic meters) of hangar space for two small shuttles, 3D4 fighters, and up to 72 human-sized power armor units or 24 giant robots. Weapon damage and range are the book''s general spacecraft ratings (printed 202); it prints no damage for the missiles here. Over 500 tons, so it cannot dodge in the normal sense: it maneuvers and takes half damage on a successful dodge. The book names no maker.', 'Aliens Unlimited p.203');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('galactic-space-fighter-craft', 'Light Armored Turrets (2, each)', 100, 'A.R. 12; S.D.C.', 1),
  ('galactic-medium-assault-craft', 'Light Armored Turrets (each)', 100, 'A.R. 12; S.D.C.', 1),
  ('galactic-heavy-assault-craft', 'Medium Armored Turrets (each)', 200, 'A.R. 13; S.D.C.', 1),
  ('galactic-battleship', 'Heavy Armored Turrets (each)', 300, 'A.R. 15; S.D.C.', 1);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('galactic-space-fighter-craft', 1, 'Light Laser Weapons', '1D4x10', 0, '5,000 feet (1.5 km)', NULL, '2, each in a light armored turret', NULL, 'Damage and range are the book''s general rating for a light spacecraft weapon (printed 202).'),
  ('galactic-medium-assault-craft', 1, 'Nuclear Missile Racks', '1D4x300', 0, '1,000 miles (1600 km)', NULL, '4 racks, 24 missiles', NULL, NULL),
  ('galactic-medium-assault-craft', 2, 'Anti-Ship Weapons', '1D6x100', 0, '10 miles (16 km)', NULL, '4', NULL, NULL),
  ('galactic-medium-assault-craft', 3, 'Long-Range Missile Launchers', NULL, 0, NULL, NULL, '2 launchers, 20 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-medium-assault-craft', 4, 'Battleship Weapons', '2D6x100', 0, '20 miles (32 km)', NULL, '3', NULL, NULL),
  ('galactic-medium-assault-craft', 5, 'Heavy Weapons', '6D6x10', 0, '25,000 feet (7.6 km)', NULL, '12', NULL, NULL),
  ('galactic-medium-assault-craft', 6, 'Short-Range Missile Racks', NULL, 0, NULL, NULL, '4 racks, 40 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-medium-assault-craft', 7, 'Mini-Missile Racks', NULL, 0, NULL, NULL, '6 racks, 72 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-heavy-assault-craft', 1, 'Battleship Weapons', '2D6x100', 0, '20 miles (32 km)', NULL, '4', NULL, NULL),
  ('galactic-heavy-assault-craft', 2, 'Nuclear Missile Racks', '1D4x300', 0, '1,000 miles (1600 km)', NULL, '2 racks, 16 missiles', NULL, NULL),
  ('galactic-heavy-assault-craft', 3, 'Long-Range Missile Racks', NULL, 0, NULL, NULL, '2 racks, 20 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-heavy-assault-craft', 4, 'Anti-Ship Weapons', '1D6x100', 0, '10 miles (16 km)', NULL, '3', NULL, NULL),
  ('galactic-heavy-assault-craft', 5, 'Heavy Weapons', '6D6x10', 0, '25,000 feet (7.6 km)', NULL, '12', NULL, NULL),
  ('galactic-heavy-assault-craft', 6, 'Medium-Range Missile Racks', NULL, 0, NULL, NULL, '4 racks', NULL, 'Missile count and damage not printed with the package.'),
  ('galactic-heavy-assault-craft', 7, 'Medium Weapons', '2D6x10', 0, '12,000 feet (3.7 km)', NULL, '12', NULL, NULL),
  ('galactic-heavy-assault-craft', 8, 'Short-Range Missile Racks', NULL, 0, NULL, NULL, '4 racks, 40 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-heavy-assault-craft', 9, 'Light Weapons', '1D4x10', 0, '5,000 feet (1.5 km)', NULL, '12', NULL, NULL),
  ('galactic-heavy-assault-craft', 10, 'Mini-Missile Racks', NULL, 0, NULL, NULL, '4 racks, 56 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-battleship', 1, 'Great Cannon', '1D6x1000', 0, '75 miles (120 km)', 'Once per melee round', '1, fixed forward', NULL, NULL),
  ('galactic-battleship', 2, 'Nuclear Missile Racks', '1D4x300', 0, '1,000 miles (1600 km)', NULL, '5 racks, 50 missiles', NULL, NULL),
  ('galactic-battleship', 3, 'Battleship Weapons', '2D6x100', 0, '20 miles (32 km)', NULL, '9', NULL, NULL),
  ('galactic-battleship', 4, 'Long-Range Missile Racks', NULL, 0, NULL, NULL, '6 racks, 60 missiles', NULL, 'Damage not printed with the package.'),
  ('galactic-battleship', 5, 'Anti-Ship Weapons', '1D6x100', 0, '10 miles (16 km)', NULL, '12', NULL, NULL),
  ('galactic-battleship', 6, 'Heavy Weapons', '6D6x10', 0, '25,000 feet (7.6 km)', NULL, '12', NULL, NULL),
  ('galactic-battleship', 7, 'Medium-Range Missile Racks', NULL, 0, NULL, NULL, '4 racks, 48 missiles', NULL, 'Damage not printed with the package.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 6 machines are in' AS assertion, count(*) AS got, 6 AS want
  FROM vehicles WHERE slug IN ('galactic-shuttle', 'galactic-cargo-shuttle', 'galactic-space-fighter-craft', 'galactic-medium-assault-craft', 'galactic-heavy-assault-craft', 'galactic-battleship');
SELECT 'their 4 locations are in' AS assertion, count(*) AS got, 4 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('galactic-shuttle', 'galactic-cargo-shuttle', 'galactic-space-fighter-craft', 'galactic-medium-assault-craft', 'galactic-heavy-assault-craft', 'galactic-battleship');
SELECT 'their 25 weapon entries are in' AS assertion, count(*) AS got, 25 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('galactic-shuttle', 'galactic-cargo-shuttle', 'galactic-space-fighter-craft', 'galactic-medium-assault-craft', 'galactic-heavy-assault-craft', 'galactic-battleship');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('galactic-shuttle', 'galactic-cargo-shuttle', 'galactic-space-fighter-craft', 'galactic-medium-assault-craft', 'galactic-heavy-assault-craft', 'galactic-battleship') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~684-aliens-unlimited-spacecraft.sql');
