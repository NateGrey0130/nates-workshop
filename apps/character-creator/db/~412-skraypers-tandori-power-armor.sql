-- Skraypers: the Tandori Serpent power armor (printed 64-65).
-- 1 vehicle rows, with 5 locations and 2 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~412-skraypers-tandori-power-armor.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('tandori-serpent-power-armor', 'Tandori Serpent Power Armor', 'rifts', 'power-armor', 'One (Tandori "Serpent" TS Power Armor; Strategic Armor Military Exoskeleton).', 'None.', 'Running 40 mph (64 km) maximum, tiring the operator at 20% of the normal fatigue rate. Leaps 15 feet (4.6 m) up or across unassisted; a thruster-assisted leap from a standstill reaches 200 feet (61 m) high and across without flight.', 'Limited flight: hover and fly at 100 mph (160 km) maximum, cruising about 60 mph (96.5 km), to about 2000 feet (610 m). The jet-propelled Flight Wing (2-3 people to attach, adds 300 pounds/135 kg) raises this to 300 mph and 10,000 feet (3048 m); the book prints the speed''s metric as 914 m. Effectively unlimited range, with the jet pack''s overheating limits.', NULL, 'Height 7.6 to 8 feet (2.26 to 2.4 m); width 3 feet (0.9 m), 12 feet (3.6 m) with the Flight Wing; length about 2.5 feet (0.7 m), 5 feet (1.5 m) with the Flight Wing.', '200 pounds (90 kg) with standard systems.', 200, 1, NULL, 750000, '750,000 Tandori credits/dollars. Poor availability to non-Tandori.', 'An ultra-light infantry and reconnaissance power armor, built nearly identical in look to the Serpent''s Tongue body armor to keep opponents guessing; it is 15% bigger and bulkier, often with obvious weapon systems and a built-in propulsion system, and most Tandori hide it under a poncho or cloak. Easily overpowered by heavier robots and power armor, but fast, maneuverable, ideal for espionage, and able to go toe to toe with most light to medium cyborgs, robots and power armor. Robot P.S. 26. No cargo. Nuclear power, average life 10 years. The book prints Heroes Unlimited figures with A.R. 18 and S.D.C. by location beside the M.D.C. stored here. Destroying the head/helmet (a called shot at -3) has a 01-70% chance of knocking the pilot unconscious; a conscious pilot loses the armor''s combat bonuses, has an exposed head, and breathes air toxic to a Tandori (attacks, combat bonuses and speed halved; coma after 2D6x10 minutes, death without a methane and nitrogen mixture). Depleting the main body shuts the armor down completely; destroying the jet pack grounds it. Sensors and optics in the helmet: laser targeting, telescopic sight, passive night vision, thermo-imaging, infrared, ultraviolet and polarization, a language translator, and all features common to power armor. Sensor bonuses: +1 to strike with long-range weapons only; +1 to parry and dodge in hand to hand, and an automatic +2 to dodge while power jumping. Customized weapons can be added: up to one hand weapon, two forearm weapons per arm and one back or shoulder weapon. Energy rifles, light rail guns and other man-size weapons can be carried, with a sidearm, knife, sword and grenades on a belt or across the chest.', 'Rifts Dimension Book 4: Skraypers p.64-65');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('tandori-serpent-power-armor', 'Rear Jet Pack (1)', 50, 'destroying it grounds the armor; 100 S.D.C.', 1),
  ('tandori-serpent-power-armor', 'Rear Mini-Missile Launcher (1)', 50, '100 S.D.C.', 2),
  ('tandori-serpent-power-armor', 'Forearm Lasers (2)', 20, 'each, one on each arm; 40 S.D.C.', 3),
  ('tandori-serpent-power-armor', 'Helmet/Head', 90, 'small target (called shot at -3); destroying it has a 01-70% chance of knocking the pilot unconscious; 160 S.D.C.', 4),
  ('tandori-serpent-power-armor', 'Main Body', 200, 'depleting it shuts the armor down completely; 400 S.D.C.', 5);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('tandori-serpent-power-armor', 1, 'Forearm Lasers (2)', '1D6 or 3D6 M.D. per single blast (two settings)', 1, '2000 feet (610 m)', 'Equal to the wearer''s combined hand to hand attacks (usually 4-6)', 'Effectively unlimited', NULL, 'Built into each forearm; point and shoot. Primary purpose assault, secondary defense. The same dice are S.D.C. in Heroes Unlimited.'),
  ('tandori-serpent-power-armor', 2, 'Back-mounted Mini-Missile Launcher (1)', 'Varies with missile type; standard issue armor piercing 1D4x10 M.D. or plasma 1D6x10 M.D.', 1, 'Usually about a mile (1.6 km)', 'One at a time or volleys of two', 'Six', NULL, 'Hooked onto the back of the jet pack. Primary purpose anti-aircraft, anti-flyers and superbeings, secondary defense. Any mini-missile can be used; fragmentation for anti-personnel work.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('tandori-serpent-power-armor');
SELECT 'their 5 locations are in' AS assertion, count(*) AS got, 5 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('tandori-serpent-power-armor');
SELECT 'their 2 weapon entries are in' AS assertion, count(*) AS got, 2 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('tandori-serpent-power-armor');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('tandori-serpent-power-armor') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~412-skraypers-tandori-power-armor.sql');
