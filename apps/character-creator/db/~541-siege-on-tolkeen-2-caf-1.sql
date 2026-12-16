-- Rifts Coalition Wars: Siege on Tolkeen 2 - Coalition Overkill: the CAF-1 Flying Leviathan
-- 1 vehicle rows, with 6 locations and 4 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~541-siege-on-tolkeen-2-caf-1.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Production catalog diff, run before this script was written (2026-12-16):
-- node scripts/catalog-diff.mjs --remote --table vehicles -> vehicles 965 rows,
-- matched 0, missing 1 (CAF-1 Flying Leviathan; nearest held "BEW Walking
-- Death", distance 12). No held vehicle names a Leviathan bomber; the FX-370C
-- Leviathan Cyborg (Free Quebec) is a different machine.
-- Read twice: the cache text, then read-columns.py over printed 108-112 and a
-- render of printed 108, 109 (art only) and 110. The sensors (system 5) are
-- in the description; the alternative troop loads are prose.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('cs-caf-1-flying-leviathan', 'CAF-1 Flying Leviathan', 'rifts', 'vehicle', '61, in three crews: a Flight Crew of 5 (pilot, co-pilot, navigator, communications officer and a bombardier who deploys the ordnance); a Combat Crew of 42 (32 SAMAS pilots, each flying his own Super SAMAS in the plane''s defense, and 10 defense gunners, one per rail gun/mini-missile turret); a Technical Crew of 14 (4 ordnance technicians, 2 gunner technicians and 8 SAMAS technicians)', 'With the internal bomb bay empty, a passenger/troop payload identical to a CTX-54 Fire Storm Mobile Fortress, in addition to the 32 defending Super SAMAS. Alternative loads range from one squad (6) of Skull Smashers or Spider-Skull Walkers, or one squad (10) of Glitter Boy Killers, through platoons (40) of Scout Spider-Skull Walkers, Hellraisers, Hellfires or CS Cyborg Strike Troopers, Terror Trooper Commandos or CS Juicers, or rocket cycles, and two platoons of Special Forces (80), to one company (160) of Light Assault SAMAS, of Super SAMAS, or of infantry with supplies and support personnel. Larger units walk in through the nose, whose nosecone detaches and hinges back.', 'None: without retractable wheels and an incredibly long runway it cannot land safely on the ground', 'Cruising 450 mph (720 km); maximum 550 mph (880 km). Maximum ceiling 40,000 feet/7.6 miles (12,200 m/12.2 km). Range effectively unlimited (nuclear); limited by the pilots'' endurance and the weapons payload', 'A flying boat: takes off from and lands on water, needing a full five miles (8 km) of relatively calm water to reach takeoff speed and roughly the same to land, though skilled pilots usually stop in considerably less. No water speed printed', 'Height 80 feet (24.4 m); fuselage width 50 feet (15.2 m); wingspan 385 feet (117.4 m); length 366 feet (111.6 m)', 'Empty 316 tons (632,000 lbs); gross fully loaded 681.75 tons (1,363,500 lbs); maximum payload (cargo) 365.75 tons (731,500 lbs)', 5000, 1, NULL, NULL, 'Not for sale: only ONE exists. Estimated development cost 150 million credits; if mass produced, the production cost would probably be about half that, eventually. Iron Heart would need at least 20 months, working around the clock, to build a second.', 'Prototype bomber aircraft: General Drogue''s resurrected Coalition ''hangar queen'', an amphibious cargo flying boat built at Iron Heart and refitted as the largest long-range bomber ever to fly, inspired by the Hughes HK-1 Spruce Goose and the Antonov An-225 Mriya. It bombs from beyond the reach of most ground defenses, defended by ten rail gun/mini-missile turrets and 32 Super SAMAS stored in a separate compartment that deploy through bomb bay-like doors in the belly. It handles like a flying brick and is hardly capable of evasive action; should the engines cut out it plummets, a weakness General Drogue has not been told of. Each engine pod has its own miniature nuclear reactor and power cell, and another runs the plane''s systems: about 10 years on a full charge. Sensory Systems: state of the art sensors and communications, including an enhanced radar that tracks up to 128 targets at once out to 250 miles (400 km) and feeds the targeting computers, giving all gunners +3 to strike with the rail guns and mini-missile pods. Standard cargo: a weapons locker in the cockpit and at each gunner''s station (a rifle, a pistol and a basic survival kit per officer), and one in the passenger compartment holding up to 10 suits of body armor, 10 rifles, 10 pistols and 10 survival kits; the cockpit crew wears personal armor in flight. Piloting skill: Pilot: Jet. Not meant for more than one sortie a day.', 'Rifts Coalition Wars: Siege on Tolkeen 2 - Coalition Overkill p.107-112');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('cs-caf-1-flying-leviathan', 'Main Body', 5000, 'Depleting it shuts the vehicle down completely; it spins out of control and crashes.', 1),
  ('cs-caf-1-flying-leviathan', 'Reinforced Pilot''s Compartment', 500, NULL, 2),
  ('cs-caf-1-flying-leviathan', 'Gunner''s Compartment', 250, NULL, 3),
  ('cs-caf-1-flying-leviathan', 'Entry Hatches (8; 2 for crew, 6 for Super SAMAS)', 200, 'Each.', 4),
  ('cs-caf-1-flying-leviathan', 'Wings (2)', 500, 'Each. Destroying one sends the vehicle spinning out of control to crash. Simply massive: no called shot needed.', 5),
  ('cs-caf-1-flying-leviathan', 'Stratolifter Engines (4)', 250, 'Each; two large megaturbines joined as one composite engine. Large and easy to hit: no called shot needed. Losing one: 75% top speed. Two: 50% top speed, piloting rolls -20%. Three: 25% top speed, piloting rolls -40%, and the plane descends 200 feet (61 m) every melee round until it lands or crashes; a piloting roll at -50% lands it, otherwise it crashes.', 6);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('cs-caf-1-flying-leviathan', 1, 'C-20R Rail Guns (10)', '1D6x10 per full damage burst of 40 rounds; at the flip of a switch, 10-round bursts of 3D6', 1, '4,000 feet (1,220 m)', 'Equal to the pilot''s combined number of hand to hand attacks per melee round', '6,000-round drum feed, 150 bursts per rail gun. Reloading a drum takes about 25 minutes untrained, 10 minutes with engineering or field armorer skills', '+3 to strike on targets the radar acquires', 'One on the nose, one on the tail, and four each (top, bottom, left side and right side) on the fore and aft sections of the fuselage. Primary purpose anti-aircraft and anti-personnel, secondary anti-missile point defense. Each turret is mated with a mini-missile pod, so each gunnery station fires either.'),
  ('cs-caf-1-flying-leviathan', 2, 'Mini-Missile Pods (10)', '1D6x10 (plasma)', 1, 'One mile (1.6 km)', 'Single shot or volleys of two, three or four', 'Ten mini-missiles per launcher', '+3 to strike on targets the radar acquires', 'One mated with each rail gun turret.'),
  ('cs-caf-1-flying-leviathan', 3, 'Cruise Missiles', 'Varies by missile type (Rifts RPG p.46, Coalition War Campaign p.97)', 1, 'Varies by missile', 'Equal to the pilot''s combined number of hand to hand attacks per melee round', 'Six heavy weapons pylons, three on each wing; each holds six medium-range or, less commonly, three long-range cruise missiles', NULL, 'A pylon could be fitted with six mini-missile pods, impractical for their short range; long-range missiles are seldom loaded. For a nuclear strike each pylon could take a single Tomahawk cruise missile.'),
  ('cs-caf-1-flying-leviathan', 4, 'Internal Bombing Modules', 'Varies with bomb type; standard armament is multi-warhead (2D4x10, plasma) or high explosive (2D6x10)', 1, 'Placed accurately from 20,000 feet/3.78 miles (6,100 m) above the ground; -2 to strike per 1,000 feet (305 m) above that', 'One at a time or in volleys of 2, 4, 6 or 8', '30 hexagonal magazines of 48 laser-guided bombs each: 1,440 bombs fully loaded', NULL, 'Primary purpose saturation assault. The bombs, roughly medium-range missiles designed for the CSN Dagger Bomber, drop through the bay doors; a spent module rotates to the back with a 15-second delay before the next. A module is on- or off-loaded in under five minutes and reloaded in nearly an hour.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('cs-caf-1-flying-leviathan');
SELECT 'their 6 locations are in' AS assertion, count(*) AS got, 6 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('cs-caf-1-flying-leviathan');
SELECT 'their 4 weapon entries are in' AS assertion, count(*) AS got, 4 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('cs-caf-1-flying-leviathan');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('cs-caf-1-flying-leviathan') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~541-siege-on-tolkeen-2-caf-1.sql');
