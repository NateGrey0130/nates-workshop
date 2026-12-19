-- Villains Unlimited: the S.C.R.E.T., Dark Tribunal and Fabricators vehicles and robots, printed 44-45, 62 and 85-89.
-- 7 vehicle rows, with 32 locations and 17 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~650-villains-unlimited-vehicles-robots-a.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('verne-corp-dragoon-armored-personnel-carrier', 'Verne Corp. Dragoon Armored Personnel Carrier', 'heroes-unlimited', 'vehicle', '3 (commander, gunner, pilot)', '6 agents or specialists', '72mph (116kmph) maximum', NULL, NULL, 'Length 18ft 4in (5.6m)', '27,998lbs (12,700kg)', 550, 0, 12, NULL, NULL, 'S.C.R.E.T. WEAPON PLATFORMS/VEHICLES, printed 44. The American S.C.R.E.T. agency''s modified version of a four-wheeled, fully amphibious armored personnel carrier used by the U.S. military and many NATO countries; the modification adds ceramic composite armor, heavy electrical, thermal and sonic insulation, and puncture-proof tires. Maximum range 650 miles (1045km). The book prints no price.', 'Villains Unlimited p.44'),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 'Cyberworks Network Thunderclap Sonic Cannon Tank', 'heroes-unlimited', 'vehicle', '3 (commander, gunner, pilot)', NULL, '45mph (72.4kmph) maximum', NULL, NULL, 'Length 21ft 0in (6.2m)', '43', 600, 0, 15, NULL, NULL, 'S.C.R.E.T. WEAPON PLATFORMS/VEHICLES, printed 44-45. A new tank in U.S. Army testing; four have gone to the American S.C.R.E.T. agency for field testing. Its main gun is a sonic cannon, with a turret-top laser cannon and two small laser turrets. Maximum range 470 miles (600km). The book prints no price.', 'Villains Unlimited p.44-45'),
  ('ah-1g-huey-cobra-scret', 'AH-1G Huey Cobra (S.C.R.E.T.)', 'heroes-unlimited', 'vehicle', '3 (pilot, co-pilot, gunner)', 'Up to 4, squeezed in', NULL, '110mph (176kmph) cruising', NULL, 'Length 53ft (16m)', '4.1', 500, 0, 12, NULL, NULL, 'S.C.R.E.T. WEAPON PLATFORMS/VEHICLES, printed 45. The American S.C.R.E.T. agency''s modified AH-1G Huey Cobra: added ceramic composite armor, heavy electrical, thermal and sonic insulation, bulletproof canopy windows and heavy-duty rotor blades. The modifications slow it, -1 to dodge. Payload 2,500lbs (1125kg). Range 359 miles (578km). A row of its own because its printed figures differ from the stock AH-1G Huey Cobra (Revised Heroes Unlimited p.225): A.R. 12 and S.D.C. 500 against no A.R. and 400, 110mph cruising against 138mph, and a different armament. The book prints no price.', 'Villains Unlimited p.45'),
  ('dt-hovercraft', 'DT Hovercraft', 'heroes-unlimited', 'vehicle', '1 pilot', '2 (4 cramped)', NULL, '150mph (241kmph) maximum; can hover or travel slowly', NULL, NULL, '500lbs (225kg)', NULL, 0, NULL, NULL, NULL, 'SPECIAL DT ALIEN ITEMS, printed 62. The Dark Tribunal aliens'' ATV hovercraft: a disk-shaped, open-air flying platform, maneuverable and fairly quiet. Maximum altitude 500ft (152.5m). The book prints no A.R., S.D.C., weapons or price for it.', 'Villains Unlimited p.62'),
  ('fw-501ws-armored-jet-cycle', 'FW-501WS Armored Jet Cycle', 'heroes-unlimited', 'vehicle', '1 pilot', '1', NULL, '350mph (560kmph) top speed', NULL, NULL, NULL, 350, 0, 18, 35000000, 'NOT CURRENTLY MARKETED; if ever sold, at least two Level One services plus $10 million, including weapons, ammunition and 10 power pellets. Monetary value $35 million. A lighter version (half A.R. and S.D.C., no LFG helmet or weapons) would be at least $18 million. PRD Plan an additional Level Two payment or $18 million a year. Power pellets $2,000 each.', 'FABRICATORS INC. VEHICLES, printed 85. An experimental Fabricators Inc. jet cycle with Whisper Silent thrusters and the jet packs'' heat dampening, kept in the company''s own arsenal. +2 to strike, parry and dodge in flight. The pilot''s helmet carries a heads-up display and the laser-sighted LFG (Look, Fire and Guide) system that aims the Gatling gun and guides the missiles by voice command. Flight 1 hour per fuel pellet, refuelled in flight; can be modified to run a week (168 hours) on a Mega E-Cell. Maximum ceiling 5000ft (1524m). The pilot can be hit only by a called shot at -3 to strike. Depleting the main body destroys it.', 'Villains Unlimited p.85'),
  ('fvr-12b-virtual-reality-battle-bot', 'FVR-12B Virtual Reality Battle-Bot', 'heroes-unlimited', 'robot', 'None; driven by an operator in the FVR-12A suit within 1000ft (305m)', NULL, 'Twice the operator''s (not for super speed characters)', NULL, NULL, 'Height 7ft (2.1m)', '500lbs (225kg)', 400, 0, NULL, 38000000, 'Two Level One services or a cash purchase, including two Mega E-cells; the FVR-12A suit is a separate purchase. Monetary value $38 million. An extra 200 main body S.D.C. costs $1.5 million. Custom features charged at five times their cost. PRD Plan an additional Level Two service or $15 million a year.', 'FABRICATORS INC. ROBOTS, printed 87-88. A combat robot controlled through the FVR-12A Armored Virtual Reality Suit; the operator moves in place and speaks through it. Shuts down beyond its 1000ft range and resumes when the operator returns within it. Attacks per melee equal the operator''s. P.S. 40, +25 to damage: restrained punch 1D6, full punch 2D6+25, power punch 4D6+25 (two attacks), kick 3D6+25, body block 4D4, judo throw 3D6+25. Optics: laser targeting, infrared, ultraviolet, night vision and telescopic to 2 miles (3.2km), others 1600ft (488m). Five E-cells (24 hours) or one Mega E-Cell (168 hours). Can also use hand-held weapons. Destroying the head blinds it and usually shuts it down; the head takes a called shot at -3. Depleting the main body shuts it down. Printed A.R.: none.', 'Villains Unlimited p.87-88'),
  ('fsr-200-sentry-robot', 'FSR-200 Sentry Robot', 'heroes-unlimited', 'robot', 'None; type one standard artificial intelligence', NULL, 'Spd 40', NULL, NULL, 'Height 6ft (1.8m), human in shape', '400lbs (180kg)', 250, 0, NULL, 38000000, 'Two Level One services or a cash purchase, including five extra Mega E-cells. Monetary value $38 million. An extra 150 main body S.D.C. costs $1.1 million. PRD Plan an additional Level Two service or $18 million a year. Options: advanced artificial intelligence $6 million, micro-nuclear power supply $12 million, human speech $200,000, three more languages $200,000, other skill programs $225,000 each (advanced intelligence only), synthetic skin and looks $450,000.', 'FABRICATORS INC. ROBOTS, printed 88-89. A humanoid guard and bodyguard robot, mechanical in look and voice unless cosmetic options are bought, understanding and answering 500 programmed questions, demands and statements. I.Q. 17, P.S. 25 (+10 damage), P.P. 17, Spd 40. Five attacks per melee as an eighth level Hand to Hand: Expert: +2 initiative, +3 strike, parry and dodge, +3 roll with impact, critical strike on 18-20; restrained punch 1D6, full punch 2D6+10, power punch 4D6+10 (two attacks), kick 3D6+10, body block 3D4, judo throw 2D6+10. Skill programs: investigative 88%, basic math, radio: basic and one language at 92%; W.P. blunt, revolver, automatic pistol, rifle, energy pistol and energy rifle. Optics to 2 miles (3.2km), others 1600ft (488m); amplified hearing to 500ft and 2,000 mechanical sounds recognised. Five E-cells (24 hours) or one Mega E-Cell (168 hours). Destroying the head blinds it and shuts it down 70% of the time; head and hands take a called shot at -3. Printed A.R.: none.', 'Villains Unlimited p.88-89');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('verne-corp-dragoon-armored-personnel-carrier', 'Wheels/Tires', 40, 'each', 1),
  ('verne-corp-dragoon-armored-personnel-carrier', 'Laser Turrets (2, small)', 40, 'each', 2),
  ('verne-corp-dragoon-armored-personnel-carrier', 'Heavy Machine Gun', 50, NULL, 3),
  ('verne-corp-dragoon-armored-personnel-carrier', 'Cannon Barrel', 80, NULL, 4),
  ('verne-corp-dragoon-armored-personnel-carrier', 'Cannon Turret', 100, NULL, 5),
  ('verne-corp-dragoon-armored-personnel-carrier', 'Mini-Spotlight', 5, NULL, 6),
  ('verne-corp-dragoon-armored-personnel-carrier', 'Main Body', 550, NULL, 7),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 'Treads (2)', 100, 'each', 1),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 'Sonic Cannon', 120, NULL, 2),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 'Laser Cannon', 70, NULL, 3),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 'Laser Turrets (2, small)', 40, 'each', 4),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 'Main Body', 600, NULL, 5),
  ('ah-1g-huey-cobra-scret', 'Main Body', 500, NULL, 1),
  ('fw-501ws-armored-jet-cycle', 'Forward Mounted Gatling Gun', 50, NULL, 1),
  ('fw-501ws-armored-jet-cycle', 'Mini-Missile Launchers (2)', 50, 'each', 2),
  ('fw-501ws-armored-jet-cycle', 'Rear Jets (2)', 75, 'each', 3),
  ('fw-501ws-armored-jet-cycle', 'Main Body', 350, NULL, 4),
  ('fvr-12b-virtual-reality-battle-bot', 'Hands (2)', 10, 'each', 1),
  ('fvr-12b-virtual-reality-battle-bot', 'Arms (2)', 50, 'each', 2),
  ('fvr-12b-virtual-reality-battle-bot', 'Legs (2)', 120, 'each', 3),
  ('fvr-12b-virtual-reality-battle-bot', 'Forearm Vibro-Blades (2)', 10, 'each', 4),
  ('fvr-12b-virtual-reality-battle-bot', 'Chest Laser', 10, NULL, 5),
  ('fvr-12b-virtual-reality-battle-bot', 'Forehead Mini-Laser', 5, NULL, 6),
  ('fvr-12b-virtual-reality-battle-bot', 'Head', 50, NULL, 7),
  ('fvr-12b-virtual-reality-battle-bot', 'Main Body', 400, 'an additional 200 can be added for $1.5 million', 8),
  ('fsr-200-sentry-robot', 'Hands (2)', 10, 'each', 1),
  ('fsr-200-sentry-robot', 'Arms (2)', 40, 'each', 2),
  ('fsr-200-sentry-robot', 'Legs (2)', 80, 'each', 3),
  ('fsr-200-sentry-robot', 'Forearm Vibro-Blades (2)', 10, 'each', 4),
  ('fsr-200-sentry-robot', 'Finger Laser', 5, NULL, 5),
  ('fsr-200-sentry-robot', 'Head', 60, NULL, 6),
  ('fsr-200-sentry-robot', 'Main Body', 250, 'an additional 150 can be added for $1.1 million', 7);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('verne-corp-dragoon-armored-personnel-carrier', 1, '90mm cannon', '2D4 x 10 per blast', 0, '6000ft (1600m)', '3 per melee maximum', '30 blasts', NULL, NULL),
  ('verne-corp-dragoon-armored-personnel-carrier', 2, '.50 caliber heavy machine gun', '7D6', 0, '2000ft (610m)', 'Bursts or wild', '300 rounds; one melee to reload', NULL, NULL),
  ('verne-corp-dragoon-armored-personnel-carrier', 3, 'Small laser turrets (2, one each side)', '4D6 per blast', 0, '600ft (183m)', '4 per melee per turret maximum', 'Effectively unlimited', NULL, NULL),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 1, 'Banshee sonic cannon', '2D4 x 10 per blast', 0, '6000ft (1600m)', '3 per melee maximum', 'Effectively unlimited', NULL, NULL),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 2, 'High-speed laser cannon', '1D4 x 10 per blast', 0, '4000ft (1200m)', '4 per melee maximum', 'Effectively unlimited', NULL, 'Mounted on top of the turret'),
  ('cyberworks-network-thunderclap-sonic-cannon-tank', 3, 'Small laser turrets (2, one each side)', '5D6 per blast', 0, '1000ft (305m)', '4 per melee per turret maximum', 'Effectively unlimited', NULL, NULL),
  ('ah-1g-huey-cobra-scret', 1, 'XM-30 30mm automatic gun (XM-140 nose turret)', '2D4 x 10', 0, '11,000ft (3355m)', 'Bursts, spray, wild; up to 80 rounds per full melee burst', '1600 rounds (20 full melees)', NULL, NULL),
  ('ah-1g-huey-cobra-scret', 2, 'High-speed laser (Cyberworks Network design)', '1D4 x 10 per blast', 0, '4000ft (1200m)', '4 per melee maximum', 'Effectively unlimited', NULL, 'In the nose turret beside the XM-30'),
  ('ah-1g-huey-cobra-scret', 3, 'Seven-tube XM-158 2.75in rocket launchers (2, one each side)', '1D6 x 10 per rocket', 0, '10,000ft (3048m), about 1.6 miles (2.5km)', 'One at a time or in volleys of 2, 3 or 4', '14 missiles', NULL, NULL),
  ('fw-501ws-armored-jet-cycle', 1, '.50 caliber Gatling gun', '1D6 x 10', 0, '4000ft (1200m)', 'Standard machinegun bursts', '500-round belt; one melee to reload; four belts standard', '+3 to strike (LFG)', 'Turret on the front underside; swivels 180 degrees across and 45 up and down'),
  ('fw-501ws-armored-jet-cycle', 2, 'Mini-missile launchers (2), heat seeker and laser guided', '1D6 x 10', 0, '11,000ft (about two miles, 3.2km)', 'Equal to the pilot''s hand to hand attacks; one at a time or volleys of 2, 4 or 6, a volley one attack', 'Six each: six heat seeker and six laser guided mini-missiles', '+4 to strike (LFG)', NULL),
  ('fvr-12b-virtual-reality-battle-bot', 1, 'Retractable forearm vibro-blades (2)', '3D6 + 25 P.S. damage bonus', 0, NULL, NULL, NULL, NULL, NULL),
  ('fvr-12b-virtual-reality-battle-bot', 2, 'Chest laser', '5D6', 0, '2000ft (610m)', 'Twice per melee', 'Effectively unlimited while powered', NULL, NULL),
  ('fvr-12b-virtual-reality-battle-bot', 3, 'Forehead mini-laser', '2D6', 0, '500ft (152m)', 'Equal to hand to hand attacks', 'Effectively unlimited while powered', NULL, NULL),
  ('fsr-200-sentry-robot', 1, 'Retractable forearm vibro-blades (2)', '3D6 + 10 P.S. damage bonus', 0, NULL, NULL, NULL, NULL, NULL),
  ('fsr-200-sentry-robot', 2, 'Concealed mouth laser', '5D6', 0, '200ft (61m)', 'Twice per melee', 'Effectively unlimited while powered', NULL, NULL),
  ('fsr-200-sentry-robot', 3, 'Finger laser', '3D6', 0, '500ft (152m)', 'Equal to hand to hand attacks', 'Effectively unlimited while powered', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 7 machines are in' AS assertion, count(*) AS got, 7 AS want
  FROM vehicles WHERE slug IN ('verne-corp-dragoon-armored-personnel-carrier', 'cyberworks-network-thunderclap-sonic-cannon-tank', 'ah-1g-huey-cobra-scret', 'dt-hovercraft', 'fw-501ws-armored-jet-cycle', 'fvr-12b-virtual-reality-battle-bot', 'fsr-200-sentry-robot');
SELECT 'their 32 locations are in' AS assertion, count(*) AS got, 32 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('verne-corp-dragoon-armored-personnel-carrier', 'cyberworks-network-thunderclap-sonic-cannon-tank', 'ah-1g-huey-cobra-scret', 'dt-hovercraft', 'fw-501ws-armored-jet-cycle', 'fvr-12b-virtual-reality-battle-bot', 'fsr-200-sentry-robot');
SELECT 'their 17 weapon entries are in' AS assertion, count(*) AS got, 17 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('verne-corp-dragoon-armored-personnel-carrier', 'cyberworks-network-thunderclap-sonic-cannon-tank', 'ah-1g-huey-cobra-scret', 'dt-hovercraft', 'fw-501ws-armored-jet-cycle', 'fvr-12b-virtual-reality-battle-bot', 'fsr-200-sentry-robot');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('verne-corp-dragoon-armored-personnel-carrier', 'cyberworks-network-thunderclap-sonic-cannon-tank', 'ah-1g-huey-cobra-scret', 'dt-hovercraft', 'fw-501ws-armored-jet-cycle', 'fvr-12b-virtual-reality-battle-bot', 'fsr-200-sentry-robot') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~650-villains-unlimited-vehicles-robots-a.sql');
