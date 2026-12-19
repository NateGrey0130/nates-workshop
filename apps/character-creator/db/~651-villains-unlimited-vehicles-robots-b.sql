-- Villains Unlimited: the Masters of Speed travelling base and the Usurper's three robots, printed 110-114 and 206-209.
-- 4 vehicle rows, with 31 locations and 11 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~651-villains-unlimited-vehicles-robots-b.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('masters-of-speed-travelling-base', 'Masters of Speed Travelling Base', 'heroes-unlimited', 'vehicle', '1 robot driver (a Fabricators Inc. FSR-200 Sentry Robot with synthetic skin and human speech) and computer assisted auto-pilot', 'The Masters of Speed team, one sleeping cubicle each', '150mph (240km) maximum', NULL, NULL, 'Semi cab with two trailers', '23', NULL, 0, 16, 34000000, 'Cost to build. One of a kind: Fabricators Inc. built it for the Masters of Speed alone and would never build another.', 'THE MASTERS OF SPEED BASES, printed 110-114. A nuclear-powered double trailer semi built by Fabricators Inc. as the Masters of Speed''s travelling base. Range unlimited while the nuclear fuel lasts (20 year life span). Computer assisted chameleon system changes license plates, body color (ten) and door logos (over 400) in under 30 seconds on cab and trailers; stolen military stealth technology makes it invisible to radar. The first trailer is living quarters; the second holds a tactical/operations room, a repair/work station and a departure/retrieval bay whose pop-out booths launch and recover the speedsters without the truck slowing (retrieval under three seconds), plus a springboard and roof hatch for Slo-Mo''s jet pack. Its laser computer tracks 48 targets and attacks eight at once. Armor stops pistol, rifle and machinegun fire, highly resistant to explosive rocket and missile attack; insulated against electrical, thermal and sonic attack; puncture-proof tires. No single main body is printed: the semi-cab and each trailer carry their own S.D.C.', 'Villains Unlimited p.110-114'),
  ('mark-ii-vanquisher-combat-robot', 'Mark II Vanquisher Combat Robot', 'heroes-unlimited', 'robot', 'None; standard artificial intelligence (I.Q. 14)', NULL, 'Spd 50 (35mph/56km)', '200mph (322km) maximum; jet thrusters in back and feet, can hover', NULL, 'Height 6ft 6in (2.0m)', '600lbs (270kg)', 300, 0, NULL, NULL, NULL, 'THE USURPER, printed 206-207. The Usurper''s first robot since faking his demise; 48 completed, eight a month planned. Obeys only the Usurper. P.S. 30, P.P. 18, Spd 50. Micro-fusion power, 6 year life span. Optics: laser targeting, infrared, ultraviolet, night vision and telescopic to 2 miles (3km), others 1600ft (480m). Amplified hearing to 500ft (152m), 5,000 mechanical sounds recognised. Speaks and understands English (Spanish being added), synthesized voice, 500 programmed questions, demands and statements; reads its languages. Jet thruster assisted leaps of 100ft (30.5m). Hand and both feet magnetic. Can use any hand-held weapon. Combat program: Heroes Unlimited p.139 basic data plus hand to hand: expert, climbing 90%/70%, radio: basic 90%, pilot automobile (jeep) 90%, pilot truck 90%, W.P. sword, revolver, automatic pistol, rifle, automatic rifle, energy pistol and energy rifle. Five attacks per melee: +2 initiative, +3 strike, +4 parry, +4 dodge, +15 damage, +2 roll with impact; restrained punch 2D6, full punch 4D6, kick 4D6, body block 3D4, judo throw 3D6; paired weapons, entangle; critical strike on 18-20. The head takes a called shot at -2; destroying it eliminates all optics and usually shuts the robot down. Depleting the main body destroys it. Printed A.R.: none. The book prints no price.', 'Villains Unlimited p.206-207'),
  ('mark-i-destroyer-combat-robot', 'Mark I Destroyer Combat Robot', 'heroes-unlimited', 'robot', 'None; standard artificial intelligence (I.Q. 14)', NULL, 'Spd 33 (22mph/36km)', NULL, NULL, 'Height 8ft (2.4m)', '1200lbs (540kg)', 500, 0, NULL, NULL, NULL, 'THE USURPER, printed 207-208. A prototype modification of the Vanquisher: larger, more armored, slower, with a particle beam weapon and no flight. Two exist; mass production undecided. P.S. 40, P.P. 18, Spd 33. Micro-fusion power, 6 year life span. Optics: laser targeting, infrared, ultraviolet, night vision and telescopic to 2 miles (3.2km), others 1600ft (480m). Amplified hearing to 500ft (152m), 5,000 mechanical sounds recognised. Speaks and understands English and Spanish, synthesized voice, 500 programmed questions, demands and statements. Hand and both feet magnetic. Can use any hand-held weapon. Combat program: Heroes Unlimited p.139 basic data plus hand to hand: expert, climbing 90%/70%, radio: basic 90%, pilot automobile (jeep) 90%, pilot truck 90%, W.P. sword, revolver, automatic pistol, automatic rifle, heavy, energy pistol and energy rifle. Four attacks per melee: +1 initiative, +3 strike, +3 parry, +3 dodge, +25 damage, +2 roll with impact; restrained punch 3D6, full punch 6D6, kick 5D6, body block 3D6, judo throw 3D6 (the bonuses line also prints a kick attack of 4D6); paired weapons, entangle; critical strike on 18-20. The head takes a called shot at -2; destroying it eliminates all optics and usually shuts the robot down. Depleting the main body destroys it. Printed A.R.: none. The book prints no price.', 'Villains Unlimited p.207-208'),
  ('hd-android', 'H.D. Android', 'heroes-unlimited', 'robot', 'None; advanced artificial intelligence (I.Q. 16), second level', NULL, 'Spd 34 (22mph/36km as printed)', NULL, NULL, 'Same as the Emperor (the Usurper)', 'Same as the Emperor (the Usurper)', 200, 0, NULL, NULL, NULL, 'THE USURPER, printed 208-209. Professor Danilek''s most advanced creation, a prototype android that looks and sounds exactly like him and stands in for him while he is away as the Usurper; programmed to mimic the despot in every way but his super abilities. A second is half finished in a secret laboratory. P.S. 25, P.P. 26, Spd 34. Micro-fusion power, 6 year life span. Optics: laser targeting, infrared, ultraviolet, night vision and telescopic to 2 miles (3.2km), others 1600ft (480m); a camera in the left eye. Amplified hearing to 500ft (152m), 5,000 mechanical sounds recognised. Speaks and understands English in Danilek''s own voice. Can use any hand-held weapon. Programs: basic combat, investigative and social science (Heroes Unlimited p.139), skills chosen to mimic the Emperor''s. Five attacks per melee as hand to hand: expert: +2 initiative, +4 strike, +5 parry, +5 dodge, +10 damage, +3 roll with impact; restrained punch 2D6, full punch 4D6, kick 3D6, body block 3D4, judo throw 2D6 (the bonuses line also prints a kick attack of 4D6); paired weapons, entangle; critical strike on 18-20. The head takes a called shot at -2; destroying it eliminates all optics but the android fights on blind. Depleting the main body destroys it. Printed A.R.: none. The book prints no price.', 'Villains Unlimited p.208-209');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('masters-of-speed-travelling-base', 'Wheels/Tires (8 per trailer, 6 on cab)', 50, 'each', 1),
  ('masters-of-speed-travelling-base', 'Headlights (4)', 10, 'each', 2),
  ('masters-of-speed-travelling-base', 'Fog Lamps (4)', 10, 'each', 3),
  ('masters-of-speed-travelling-base', 'Bullet-Proof Windshields', 200, NULL, 4),
  ('masters-of-speed-travelling-base', 'Laser Turrets (8)', 40, 'each', 5),
  ('masters-of-speed-travelling-base', 'Mini-Missile Launchers (2)', 100, 'each', 6),
  ('masters-of-speed-travelling-base', 'Departure/Retrieval Bay (1)', 120, NULL, 7),
  ('masters-of-speed-travelling-base', 'Ceiling Exit Hatch (1)', 50, NULL, 8),
  ('masters-of-speed-travelling-base', 'Interior Walls (many)', 50, 'each', 9),
  ('masters-of-speed-travelling-base', 'Robot Driver (1)', 150, NULL, 10),
  ('masters-of-speed-travelling-base', 'Semi-Cab', 600, NULL, 11),
  ('masters-of-speed-travelling-base', 'Trailers (2)', 1000, 'each', 12),
  ('mark-ii-vanquisher-combat-robot', 'Hand (1)', 10, NULL, 1),
  ('mark-ii-vanquisher-combat-robot', 'Ion Blaster (1)', 25, NULL, 2),
  ('mark-ii-vanquisher-combat-robot', 'Arms (2)', 50, 'each', 3),
  ('mark-ii-vanquisher-combat-robot', 'Forearm Blade (1)', 10, NULL, 4),
  ('mark-ii-vanquisher-combat-robot', 'Legs (2)', 100, 'each', 5),
  ('mark-ii-vanquisher-combat-robot', 'Head', 50, NULL, 6),
  ('mark-ii-vanquisher-combat-robot', 'Main Body', 300, NULL, 7),
  ('mark-i-destroyer-combat-robot', 'Hand (1)', 25, NULL, 1),
  ('mark-i-destroyer-combat-robot', 'Particle Beam Arm (1)', 50, NULL, 2),
  ('mark-i-destroyer-combat-robot', 'Arms (2)', 70, 'each', 3),
  ('mark-i-destroyer-combat-robot', 'Forearm Blade (1)', 10, NULL, 4),
  ('mark-i-destroyer-combat-robot', 'Legs (2)', 140, 'each', 5),
  ('mark-i-destroyer-combat-robot', 'Head', 70, NULL, 6),
  ('mark-i-destroyer-combat-robot', 'Main Body', 500, NULL, 7),
  ('hd-android', 'Hands (2)', 10, 'each', 1),
  ('hd-android', 'Arms (2)', 50, 'each', 2),
  ('hd-android', 'Legs (2)', 100, 'each', 3),
  ('hd-android', 'Head', 50, NULL, 4),
  ('hd-android', 'Main Body', 200, NULL, 5);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('masters-of-speed-travelling-base', 1, 'Mini-laser turrets (8)', '4D6 per blast', 0, '2000ft (610m)', '4 per turret per melee maximum', 'Effectively unlimited', NULL, NULL),
  ('masters-of-speed-travelling-base', 2, 'Mini-missile launchers (2, one concealed in each trailer roof), laser guided', '1D6 x 10 per missile', 0, '10,000ft (3050m), just under two miles', 'One at a time or volleys of 2 or 3; as many as four attacks per melee', 'Six; one minute (4 melee rounds) to reload', NULL, NULL),
  ('masters-of-speed-travelling-base', 3, 'Caltrop dispenser (rear trailer undercarriage)', '1D4 per caltrop', 0, NULL, '200 caltrops per dispensing', '1000 caltrops, five dispensings', NULL, 'A pursuing driver rolls a D20 at -4 (15 or higher notices); a failure punctures 1D4 tires and needs a piloting roll at -50% to avoid a crash. Hover vehicles are unaffected; robots take 1D4 x 10. The book prints a swerve table for it.'),
  ('masters-of-speed-travelling-base', 4, 'Smoke screen dispenser', NULL, 0, '40 x 40 x 40ft (12.2m) cloud', NULL, 'Three smoke screens', NULL, 'Pursuers lose sight of the truck for three seconds; driving through needs a piloting roll at -40%. Dissipates in 1D4 minutes.'),
  ('masters-of-speed-travelling-base', 5, 'Oil slick dispenser', NULL, 0, '20ft (6m) swath of roadway', NULL, 'Three oil slicks', NULL, 'Drivers roll piloting at -60%, and -5% more per 10mph (16km) above 60mph (96.5km), or skid off the road or crash.'),
  ('mark-ii-vanquisher-combat-robot', 1, 'Retractable forearm sabre (right arm)', '4D6', 0, NULL, NULL, NULL, NULL, NULL),
  ('mark-ii-vanquisher-combat-robot', 2, 'Heavy ion blaster (in place of the left forearm and hand)', '6D6', 0, '1200ft (368m)', 'Three per melee only', 'Effectively unlimited', NULL, NULL),
  ('mark-i-destroyer-combat-robot', 1, 'Retractable forearm sabre (right arm)', '4D6', 0, NULL, NULL, NULL, NULL, NULL),
  ('mark-i-destroyer-combat-robot', 2, 'Particle beam blaster (in place of the left forearm and hand)', '1D6 x 10', 0, '2000ft (610m)', 'Twice per melee only', 'Effectively unlimited', NULL, NULL),
  ('hd-android', 1, 'Retractable claws (right hand)', '1D6', 0, NULL, NULL, NULL, NULL, NULL),
  ('hd-android', 2, 'Wrist blaster (left forearm)', '3D6', 0, '660ft (195m)', 'Equal to hand to hand attacks', 'Effectively unlimited', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 4 machines are in' AS assertion, count(*) AS got, 4 AS want
  FROM vehicles WHERE slug IN ('masters-of-speed-travelling-base', 'mark-ii-vanquisher-combat-robot', 'mark-i-destroyer-combat-robot', 'hd-android');
SELECT 'their 31 locations are in' AS assertion, count(*) AS got, 31 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('masters-of-speed-travelling-base', 'mark-ii-vanquisher-combat-robot', 'mark-i-destroyer-combat-robot', 'hd-android');
SELECT 'their 11 weapon entries are in' AS assertion, count(*) AS got, 11 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('masters-of-speed-travelling-base', 'mark-ii-vanquisher-combat-robot', 'mark-i-destroyer-combat-robot', 'hd-android');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('masters-of-speed-travelling-base', 'mark-ii-vanquisher-combat-robot', 'mark-i-destroyer-combat-robot', 'hd-android') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~651-villains-unlimited-vehicles-robots-b.sql');
