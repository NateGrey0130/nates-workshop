-- Aliens Unlimited: the S.H.O.C.K. Mobile Headquarters and S.H.O.C.K. Prime (printed 45-46)
-- 2 vehicle rows, with 0 locations and 1 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~659-aliens-unlimited-shock-mobile-hq.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('shock-mobile-headquarters', 'S.H.O.C.K. Mobile Headquarters', 'heroes-unlimited', 'vehicle', '2-4 technicians', NULL, '120 mph (192 km) maximum; 40 mph (64 km) cruising', NULL, NULL, NULL, '2 (1800 kg)', 400, 0, 10, NULL, 'No cost printed.', 'S.H.O.C.K.''s armored surveillance van, usually a two-ton moving van; 400 S.D.C. for a van, 950 for a semi-truck and trailer combined. No weapon systems of its own; one occupant usually wears S.H.O.C.K. Armor. Systems: audio surveillance 600-800 ft (183-244 m) with shotgun and contact microphones; scrambled wide band radio, 60 miles (96 km); multi-media recording; sound analyzing and filing programs on its mainframe; rotating optics mast with low-light, starlight, infrared, ultraviolet and thermo-imaging; motion detectors 75 ft (23 m); feeds all its sensor data in real time to S.H.O.C.K. Armor within 4 miles (6.4 km); paramedic-level medical gear. Optional armor: +150 S.D.C. to vans and small trucks or +400 to a semi and trailer, at -10 mph (16 km) maximum speed and -10% to piloting skills.', 'Aliens Unlimited p.45'),
  ('shock-prime-mobile-headquarters', 'S.H.O.C.K. Prime Mobile Headquarters', 'heroes-unlimited', 'vehicle', 'Technicians and a medical doctor, with 2-4 soldiers in S.H.O.C.K. Armor always aboard', NULL, '95 mph (152 km) maximum; 55 mph (88 km) cruising', NULL, NULL, 'Eighteen-wheel semi with box trailer', NULL, 1500, 0, 15, NULL, 'No cost printed.', 'The elite S.H.O.C.K. Prime unit''s armored semi, stocked for 2 months in the field; 1500 S.D.C. is truck and armor combined. Carries the Mobile Headquarters'' systems 1-7 at +10% range, full medical facilities with a doctor able to operate in the field, and an experimental stolen holding cell whose bars are ion/particle beams: breaking a beam does 2D4x10 damage to the object, even an invulnerable character, with a 40% chance the whole bar system shuts down.', 'Aliens Unlimited p.45-46');

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('shock-prime-mobile-headquarters', 1, 'Concealed 7.62 mm Machinegun Turrets (2)', '5D6 per round', 0, '2000 ft (610 m)', 'Aimed, burst or wild (Modern Weapon Proficiencies, machinegun)', 'About 1500 rounds each: two full minutes (10 full melee bursts) of continuous fire', NULL, 'Two concealed turrets, one machinegun each.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 2 machines are in' AS assertion, count(*) AS got, 2 AS want
  FROM vehicles WHERE slug IN ('shock-mobile-headquarters', 'shock-prime-mobile-headquarters');
SELECT 'their 0 locations are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('shock-mobile-headquarters', 'shock-prime-mobile-headquarters');
SELECT 'their 1 weapon entries are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('shock-mobile-headquarters', 'shock-prime-mobile-headquarters');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('shock-mobile-headquarters', 'shock-prime-mobile-headquarters') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~659-aliens-unlimited-shock-mobile-hq.sql');
