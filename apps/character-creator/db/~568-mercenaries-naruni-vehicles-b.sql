-- Rifts Mercenaries: the Naruni Mecha-Knight, Death-Knight, Nomad, Crescent Moon and Boomerang (printed 134-140)
-- 5 vehicle rows, with 45 locations and 20 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~568-mercenaries-naruni-vehicles-b.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('mecha-knight-medium-powered-armor', 'Mecha-Knight Medium Powered Armor', 'rifts', 'power-armor', 'One', NULL, 'Running 44 mph (70 km) maximum; running tires the operator at 10% of the usual fatigue rate. Leaps 15 feet (4.6 m) high or across unassisted by the thrusters; a jet-thrust-assisted leap reaches 100 feet (30.5 m) high and 200 feet (61.0 m) across without attaining flight', 'Hovers in a stationary position up to 500 feet (152 m) or flies at up to 300 mph (480 km)', NULL, 'Height 10 ft (3.0 m) head to toe, 11 ft (3.4 m) with the wings extended; width 5 ft (1.5 m) wings down, 16 ft (4.9 m) wings extended; length 5 ft (1.5 m)', '1 ton', 400, 1, NULL, 25000000, 'Black market: 25 million credits for a complete suit. A Naruni personal force field can be added at extra cost.', 'Model MK-PA12; class: Medium Strategic Environmental Exo-Skeleton. Naruni Enterprises power armor with a medieval-knight look and an energy sword, popular with Cyber-Knights and would-be warriors; its armor is second only to the Glitter Boy''s, it out-flies and out-armors the Coalition SAMAS, and its particle beam rifle rivals most artillery. It can carry a Naruni personal force field. Physical strength: equal to a P.S. 40. Power: nuclear, average energy life 15 years. Cargo: none.', 'Rifts Mercenaries p.134-135'),
  ('death-knight-assault-robot', 'Death-Knight Assault Robot', 'rifts', 'robot', 'Three: one pilot, one co-pilot and one gunner; the pilot can handle all functions if necessary', 'Up to four', 'Running 70 mph (112 km) maximum; running does not tire the robot and the speed can be kept up indefinitely. Leaping is not recommended: only from a running start, about 20 feet (6.1 m) lengthwise and five or six feet (1.5 to 1.8 m) high, with a 01-60% chance of falling over on every leap; a fall costs all its attacks for one melee round', NULL, NULL, 'Height 30 ft (9.1 m); width 16 ft (4.9 m); length 14 ft (4.3 m)', '40 tons fully loaded', 600, 1, NULL, 90000000, 'Black market: 90 million credits for a new, undamaged, fully powered unit with fully functioning weapon systems.', 'Model DK-AR500; class: Infantry Assault Robot Vehicle. A large Naruni Enterprises combat robot with a fantasy look meant to frighten; its helmeted skeleton head sometimes gets it mistaken for a Coalition robot. It and the Mecha-Knight are becoming favorites of Techno-Wizards, who enchant them, and mercenaries and small kingdoms buy as many as they can. Physical strength: equal to a P.S. 60. Power: nuclear, average energy life 18 years. Cargo: minimal, about 4 feet (1.2 m). The Contents lists it on p.137; its stat block is on printed 136.', 'Rifts Mercenaries p.136'),
  ('nomad-scout-robot', 'Nomad Scout Robot', 'rifts', 'robot', 'One pilot', 'Two', 'Running 150 mph (240 km) maximum. Leaps 15 feet (4.6 m) high or across; add 10 feet (3.0 m) with a running start', NULL, NULL, 'Height 16 ft (4.9 m); width 7 ft (2.1 m); length 5 ft (1.5 m)', '12 tons fully loaded', 470, 1, NULL, 20000000, 'Black market: 20 million credits for a new, undamaged, fully powered Nomad with all weapons and equipment and the Variable Camouflage System.', 'Model N-SR20; class: Infantry Reconnaissance Robot. A small Naruni Enterprises robot, nearly a power armor suit, built around a stealth system with a chameleon light-distortion field that blends it into the terrain; popular with wilderness scouts and mercenaries. It is more lightly armed than other Naruni vehicles. Physical strength: equal to a P.S. 40. Power: nuclear, average energy life 20 years. Cargo: minimal, about four feet (1.2 m) for clothing, weapons and personal items.', 'Rifts Mercenaries p.139'),
  ('crescent-moon-delta-wing-spaceplane', 'Crescent Moon Delta-Wing Spaceplane', 'rifts', 'vehicle', 'Two: pilot and co-pilot/gunner', 'Two', NULL, 'Hovers stationary or flies at up to Mach 5.5 (about 3700 mph/5920 km); can break away from Earth''s gravity. Cruising speed 100 to 600 mph (160 to 960 km)', NULL, 'Height 12 ft (3.7 m); wingspan 60 ft (18.3 m); length 40 ft (12.2 m)', '30 tons', 600, 1, NULL, 50000000, 'Black market: 50 million credits.', 'Model CM-DW1000; class: Fighter/Attack Aircraft. A hypersonic Naruni Enterprises spaceplane that can fly and fight in space and might breach the defenses around the planet, though nobody has tried. Contra-gravity generators (not developed on Rifts Earth) make it very fast and maneuverable, let it hover, land on any flat surface without a runway, and fly despite its heavy armor. A weak radar signature and several stealth systems give -25% to all sensory equipment rolls against it. The highest-performance aircraft on the planet at the time of the book. Power: nuclear, average energy life 10 years. Cargo: a small 3 x 3 ft (0.9 x 0.9 m) area.', 'Rifts Mercenaries p.139-140'),
  ('boomerang-attack-aerodyne', 'Boomerang Attack Aerodyne', 'rifts', 'vehicle', 'Two: pilot and gunner', NULL, NULL, 'Hovers in a stationary position up to 2500 feet (762 m) or flies at up to 300 mph (480 km)', NULL, 'Height 12 ft (3.7 m); width 30 ft (9.1 m); length 30 ft (9.1 m)', '10 tons', 320, 1, NULL, 8000000, 'Black market: 8 million credits.', 'Model B-AA14; class: Attack Aerodyne. A V-shaped Naruni Enterprises aircraft whose propulsion system sits on its underside and pushes it like a helicopter in reverse; as maneuverable as a helicopter but with less vulnerable systems. Its pilots favor a fast attack sweep followed by a very tight turn for a second sweep, the boomerang effect. Power: nuclear, average life 10 years. Cargo: a small 3 x 3 ft (0.9 x 0.9 m) area.', 'Rifts Mercenaries p.140');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('mecha-knight-medium-powered-armor', 'Shoulder Wings (2)', 70, 'Each.', 1),
  ('mecha-knight-medium-powered-armor', 'Medium Laser (right shoulder)', 30, NULL, 2),
  ('mecha-knight-medium-powered-armor', 'Main Rear Jets', 90, 'Each. The book prints the count as empty parentheses.', 3),
  ('mecha-knight-medium-powered-armor', 'Lower Maneuvering Jets', 50, 'Each. The book prints the count as empty parentheses.', 4),
  ('mecha-knight-medium-powered-armor', 'Arms (2)', 100, 'Each.', 5),
  ('mecha-knight-medium-powered-armor', 'Energy Sword', 90, NULL, 6),
  ('mecha-knight-medium-powered-armor', 'Rifle-Shaped Particle Beam Cannon', 120, NULL, 7),
  ('mecha-knight-medium-powered-armor', 'Legs (2)', 150, 'Each.', 8),
  ('mecha-knight-medium-powered-armor', 'Head', 130, 'Destroying it has a 01-70% chance of knocking the pilot unconscious; a conscious pilot loses the power armor combat bonuses to strike, parry and dodge, and the pilot''s head is exposed. A small target: a called shot at -3 to strike.', 9),
  ('mecha-knight-medium-powered-armor', 'Main Body', 400, 'Depleting it shuts the armor down completely, leaving the pilot vulnerable.', 10),
  ('death-knight-assault-robot', 'Hands (2)', 60, 'Each.', 1),
  ('death-knight-assault-robot', 'Forearms (2)', 100, 'Each.', 2),
  ('death-knight-assault-robot', 'Forearm Particle Beam Cannon (left arm)', 120, NULL, 3),
  ('death-knight-assault-robot', 'Energy Axe', 160, NULL, 4),
  ('death-knight-assault-robot', 'Upper Arms (2)', 120, 'Each.', 5),
  ('death-knight-assault-robot', 'Legs (2)', 240, 'Each.', 6),
  ('death-knight-assault-robot', 'Missile Launchers (four on chest)', 80, 'Each.', 7),
  ('death-knight-assault-robot', 'Laser (Left Shoulder)', 120, NULL, 8),
  ('death-knight-assault-robot', 'Belly Rail Gun', 100, NULL, 9),
  ('death-knight-assault-robot', 'Sensors (2 in head, 1 on right shoulder)', 10, 'Each. Destroying all three destroys the main radar and targeting system (no bonuses to strike, parry or dodge). Small targets: a called shot at -3 to strike.', 10),
  ('death-knight-assault-robot', 'Main Access Hatch (1; top)', 80, 'Depleting it opens the robot to entry from the top; the inner hatch has only 50 M.D.C.', 11),
  ('death-knight-assault-robot', 'Emergency Hatch (1; top rear)', 80, NULL, 12),
  ('death-knight-assault-robot', 'Main Body', 600, 'Depleting it destroys the robot, shutting it down completely.', 13),
  ('death-knight-assault-robot', 'Reinforced Crew Compartment', 200, NULL, 14),
  ('nomad-scout-robot', 'Upper Arms/Shoulders', 130, NULL, 1),
  ('nomad-scout-robot', 'Rail Gun (Right Shoulder)', 100, NULL, 2),
  ('nomad-scout-robot', 'Searchlight (Left Shoulder)', 5, NULL, 3),
  ('nomad-scout-robot', 'Sensor Array (2; left shoulder and head)', 20, 'Each. Destroying them destroys the main radar and targeting system (no bonuses to strike, parry or dodge). Small targets: a called shot at -3 to strike.', 4),
  ('nomad-scout-robot', 'Missile Launcher in Upper Torso', 30, NULL, 5),
  ('nomad-scout-robot', 'Head', 120, NULL, 6),
  ('nomad-scout-robot', 'Hands (2)', 60, 'Each.', 7),
  ('nomad-scout-robot', 'Arms (2)', 120, 'Each.', 8),
  ('nomad-scout-robot', 'Laser on Left Arm', 40, NULL, 9),
  ('nomad-scout-robot', 'Legs (2)', 200, 'Each.', 10),
  ('nomad-scout-robot', 'Main Body', 470, 'Depleting it destroys the robot, shutting it down completely.', 11),
  ('crescent-moon-delta-wing-spaceplane', 'Main Jet Thrusters (4)', 90, 'Each.', 1),
  ('crescent-moon-delta-wing-spaceplane', 'Weapons Pod (Underbelly)', 200, NULL, 2),
  ('crescent-moon-delta-wing-spaceplane', 'Missile Launchers (4; 2 on each wing)', 60, 'Each.', 3),
  ('crescent-moon-delta-wing-spaceplane', 'Pilot''s Compartment', 150, NULL, 4),
  ('crescent-moon-delta-wing-spaceplane', 'Main Body', 600, NULL, 5);

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('boomerang-attack-aerodyne', 'Propulsion System', 120, 'Destroying it incapacitates the craft, but it can glide down to a safe landing. Well shielded: a called shot at -3 to strike.', 1),
  ('boomerang-attack-aerodyne', 'Mini-Missile Launchers (4)', 20, 'Each.', 2),
  ('boomerang-attack-aerodyne', 'Rail Gun Cannon, front', 100, NULL, 3),
  ('boomerang-attack-aerodyne', 'Pilots'' Compartment', 100, NULL, 4),
  ('boomerang-attack-aerodyne', 'Main Body', 320, NULL, 5);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('mecha-knight-medium-powered-armor', 1, 'Particle Beam Rifle', '2D4x10 M.D.', 1, '4000 feet (1220 m)', 'Standard', 'Effectively unlimited; connected to the armor''s power supply', NULL, 'A giant, long-ranged particle beam rifle weighing 800 lbs (360 kg), clamped to the suit''s right side when the sword is in use. Using the rifle and the sword at once is -2 to both. Assault; secondary defense. The introduction calls it an arm-mounted cannon; the weapon list prints a rifle.'),
  ('mecha-knight-medium-powered-armor', 2, 'Energy Sword', '1D6x10 M.D. per energized strike, or 1D6 as a blunt weapon', 1, 'Close combat', 'Equal to the number of combined hand to hand attacks', 'Effectively unlimited', NULL, 'A huge energy sword weighing 40 lbs (18 kg), used as a bludgeon or energized to cut mega-damage structures; it clips to the suit''s left side while the rifle is in use. Using both at once is -2 to both. Assault.'),
  ('mecha-knight-medium-powered-armor', 3, 'Laser (Right Shoulder)', '3D6 M.D.', 1, '2000 feet (610 m)', 'Standard', 'Effectively unlimited', NULL, 'A medium laser on the shoulder, usable at all times as a secondary weapon. Weighs 100 lbs (45 kg). Defense; secondary assault.'),
  ('mecha-knight-medium-powered-armor', 4, 'Hand to Hand Combat', 'Restrained punch 1D4 M.D., full strength punch 2D4 M.D., power punch 3D6 M.D. (counts as two attacks), kick 2D6 M.D., leap kick 4D6 M.D. (counts as two attacks)', 1, NULL, NULL, NULL, NULL, 'Mega-damage hand to hand combat instead of a weapon.'),
  ('death-knight-assault-robot', 1, 'Particle Beam Cannon', '1D6x10+10 M.D.', 1, '6000 feet (1830 m)', 'Standard', 'Effectively unlimited but restricted: 60 blasts fully charged, recharging at one blast per minute (four melee rounds)', NULL, 'Draws on a special capacitor the nuclear engine charges slowly. Weighs 1.4 tons. Anti-armor; secondary defense.'),
  ('death-knight-assault-robot', 2, 'Energy Axe', '2D6x10 M.D. per plasma energized strike, or 2D6 M.D. as a blunt weapon', 1, 'Close combat only', 'Equal to the combined hand to hand attacks', 'Effectively unlimited', NULL, 'A huge energy axe weighing 800 lbs (360 kg), used as a bludgeon or energized to cut mega-damage structures. Assault.'),
  ('death-knight-assault-robot', 3, 'Missile Launchers (4)', 'Varies with missile type', 1, 'About 50 miles (80 km)', 'One at a time or volleys of 2, 3, 4, 6 or 8 per melee', '32 total, eight per launcher', NULL, 'The book says they fire short-range missiles and prints a range of about 50 miles (80 km); both are kept as printed. Assault; secondary defense.'),
  ('death-knight-assault-robot', 4, 'Laser Gun', '3D6+2 M.D. for a single blast, 1D6x10 M.D. per multiple pulse burst (three simultaneous shots)', 1, '4000 feet (1220 m)', 'Standard', 'Effectively unlimited', NULL, 'Shoulder-mounted; rotates 180 degrees upward and is used mostly against fliers. Anti-aircraft; secondary defense.'),
  ('death-knight-assault-robot', 5, 'Belly Rail Gun', '1D6x10 M.D. per 40-round burst; fires bursts only', 1, '4000 feet (1220 m)', 'Standard', '40,000-round drum, 1000 bursts; reloading a drum takes about five minutes', NULL, 'Designed to scatter ground troops. Anti-personnel; secondary defense.'),
  ('death-knight-assault-robot', 6, 'Hand to Hand Combat', 'Restrained punch 1D6 M.D., full strength punch 3D6+2 M.D., power punch 6D6 M.D., body block 2D6 M.D., stomp 2D6 M.D., kick 2D4 M.D.; leap kick is not possible', 1, NULL, NULL, NULL, NULL, 'Combat abilities are as the UAR-1 Enforcer''s, with these damages in their place.'),
  ('nomad-scout-robot', 1, 'Rail Gun Turret', '1D6x10 M.D. per 40-round burst; fires bursts only', 1, '4000 feet (1220 m)', 'Standard', '1200-round drum, 30 bursts', NULL, 'Mounted on the right shoulder; rotates up 180 degrees to track airborne targets. Weighs 1 ton. Anti-aircraft; secondary anti-armor and defense.'),
  ('nomad-scout-robot', 2, 'Missile Launcher', 'Varies with missile type', 1, 'About one mile (1.6 km)', 'One at a time or volleys of two, three or four missiles', '16 mini-missiles', NULL, 'A rapid-fire mini-missile launcher on the chest, loaded with fragmentation missiles against personnel or plasma missiles against vehicles. Anti-armor and anti-personnel; secondary defense.'),
  ('nomad-scout-robot', 3, 'Laser Gun', '3D6+2 M.D. for a single blast, or 1D6x10 M.D. per multiple pulse burst (three simultaneous shots)', 1, '2000 feet (610 m)', 'Standard', 'Effectively unlimited', NULL, 'A high-intensity pulse laser on the left arm. Anti-armor; secondary defense.'),
  ('nomad-scout-robot', 4, 'Hand to Hand Combat', NULL, 1, NULL, NULL, NULL, NULL, 'Mega-damage hand to hand combat instead of a weapon; the book prints no damage table and says its combat abilities are identical to the UAR-1 Enforcer''s.'),
  ('nomad-scout-robot', 5, 'Camouflage System', NULL, 0, NULL, NULL, NULL, '-20% to Detect Ambush and Detect Concealment rolls against it', 'The exterior changes color to match the predominant colors of the surrounding terrain in 1D4 melees. It also masks infrared and thermal emissions, making heat sensors useless against it.'),
  ('crescent-moon-delta-wing-spaceplane', 1, 'Weapons Pod', 'Plasma projector 2D6x10 M.D. per blast; pulse laser 1D6x10+6 M.D.; simultaneous blast 4D4x10 M.D. (counts as two attacks)', 1, '6000 feet (1830 m)', 'Standard', 'Effectively unlimited', NULL, 'A rotating turret with a high-intensity plasma projector and a pulse laser, whose thinner barrel sits below the projector. Weighs 4 tons. Anti-aircraft and anti-armor; secondary defense.'),
  ('crescent-moon-delta-wing-spaceplane', 2, 'Missile Launchers (4)', 'Varies with missile type', 1, 'Varies with missile type', 'One at a time or in volleys of two, three, four, six or eight missiles', '20 missiles (5 per launcher)', NULL, 'Medium-range missile launchers. Anti-armor and anti-aircraft; secondary defense.'),
  ('crescent-moon-delta-wing-spaceplane', 3, 'Nose Laser', '1D4x10+6 M.D.', 1, '6000 feet (1830 m)', 'Standard', 'Effectively unlimited', NULL, 'A second pulse laser mounted in the nose. Anti-aircraft; secondary defense.'),
  ('boomerang-attack-aerodyne', 1, 'Rail Gun Cannon', '2D4x10 M.D. per 80-round burst; fires bursts only', 1, '6000 feet (1830 m)', 'Standard', '20,000 rounds, 250 bursts', NULL, 'A heavy rail gun firing high-density heavy rounds; firing it makes the Boomerang tremble in mid-air. Weighs 1.5 tons. Anti-armor and anti-aircraft; secondary defense.'),
  ('boomerang-attack-aerodyne', 2, 'Mini-Missile Launchers (4)', 'Varies with missile type', 1, 'About 1 mile (1.6 km)', 'One at a time or volleys of 2, 4, 6 or 8 missiles', '40, 10 missiles per launcher', NULL, 'Side-mounted. Anti-personnel and anti-aircraft; secondary defense.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 machines are in' AS assertion, count(*) AS got, 5 AS want
  FROM vehicles WHERE slug IN ('mecha-knight-medium-powered-armor', 'death-knight-assault-robot', 'nomad-scout-robot', 'crescent-moon-delta-wing-spaceplane', 'boomerang-attack-aerodyne');
SELECT 'their 45 locations are in' AS assertion, count(*) AS got, 45 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('mecha-knight-medium-powered-armor', 'death-knight-assault-robot', 'nomad-scout-robot', 'crescent-moon-delta-wing-spaceplane', 'boomerang-attack-aerodyne');
SELECT 'their 20 weapon entries are in' AS assertion, count(*) AS got, 20 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('mecha-knight-medium-powered-armor', 'death-knight-assault-robot', 'nomad-scout-robot', 'crescent-moon-delta-wing-spaceplane', 'boomerang-attack-aerodyne');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('mecha-knight-medium-powered-armor', 'death-knight-assault-robot', 'nomad-scout-robot', 'crescent-moon-delta-wing-spaceplane', 'boomerang-attack-aerodyne') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~568-mercenaries-naruni-vehicles-b.sql');
