-- Rifts Coalition Wars: Siege on Tolkeen 1 - Sedition: the Ram Rocket Wagon
-- 1 vehicle rows, with 6 locations and 3 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~534-siege-on-tolkeen-1-ram-rocket-wagon.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('tw-ram-rocket-wagon', 'Ram Rocket Wagon', 'rifts', 'vehicle', 'Two or three: a gunner/artillery officer, a back-up gunner and a driver, plus the animal, being(s) or vehicle that hauls the trailer', NULL, '20% less than the maximum speed of the creature or vehicle pulling it (ground and Floater versions alike)', 'Floater versions only (about one third are Floaters); 20% less than whatever pulls it', 'None; can be carried or mounted on ships and barges', '14 ft tall overall, 10 ft (3 m) without the Ram Rocket; 8 ft (2.4 m) wide; 16 ft (4.9 m) long', '7 tons. Cargo: can carry up to a ton and pull over two tons', 240, 1, NULL, NULL, 'Not available for sale; presumably millions of credits.', 'Techno-Wizard (or Bio-Wizard blend) mobile artillery: a towed M.D.C. cart on four spiked wheels with a hitch, an armored rear cap housing a contained Lesser Fire Elemental (suspected) that powers it, a ram-skull Ram Rocket on top that doubles as a plasma cannon until launched, and four short-range missile ball turrets behind the wheels. Missiles fire on the gunner''s verbal or mental command. Drawn by animals, supernatural beings such as Gargoyles or Brodkil, D-Bees, or a truck or combat vehicle. Sensors, if any, are ordinary portable units. Destroying the main body frees the elemental and does 1D6x10 M.D. to the crew if on or within 6 ft (1.8 m); destroying the Cap frees it with no explosion and leaves the rest intact.', 'Rifts Coalition Wars: Siege on Tolkeen 1 - Sedition p.88-90');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('tw-ram-rocket-wagon', 'Wheels (4)', 50, 'Each. Small and/or difficult to strike: a called shot, and even then -3 to strike.', 1),
  ('tw-ram-rocket-wagon', 'Short-Range Missiles (4)', 10, 'Each. Small and/or difficult to strike: a called shot, and even then -3 to strike.', 2),
  ('tw-ram-rocket-wagon', 'Ram Rocket/Cannon (1)', 100, NULL, 3),
  ('tw-ram-rocket-wagon', 'Cap/Energy Containment Compartment (1; rear)', 180, 'Destroying it releases the elemental with no explosion; the rest of the vehicle stays intact.', 4),
  ('tw-ram-rocket-wagon', 'Hitch Section (1; forward)', 100, NULL, 5),
  ('tw-ram-rocket-wagon', 'Main Body', 240, 'Destroying it frees the elemental; the crew on or within 6 ft (1.8 m) take 1D6x10 M.D.', 6);

INSERT OR IGNORE INTO vehicle_weapons (vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note) VALUES
  ('tw-ram-rocket-wagon', 1, 'Ram Rocket as a Cannon', '4D6 per single blast, or 1D4x10+2 per simultaneous double blast (counts as one melee attack)', 1, '3000 ft (914 m)', 'Each blast counts as one melee attack', 'Effectively unlimited', NULL, 'Magical fire bolts from the ram skull''s eyes. Primary purpose artillery assault, secondary troop support. Lost once the Ram Rocket is launched.'),
  ('tw-ram-rocket-wagon', 2, 'Medium Long-Range Ram Rocket', '4D6x10 to a 40 ft (12.2 m) radius; 01-75% chance combustibles catch fire', 1, 'Up to 100 miles (160 km)', 'One', 'One', NULL, 'Mounted on top of the rear cap. Primary purpose anti-aircraft and artillery, secondary defense and troop support. Field units rarely carry a second; units facing a mass army have a reload team with 12 to 72 more rockets in an armored transport. A replacement needs a Techno-Wizard and takes 1D4+2 minutes to install and activate; the rocket is inert until attached and powered by the elemental.'),
  ('tw-ram-rocket-wagon', 3, 'Short-Range Missiles (4)', '1D6x10 to a 10 ft (3 m) radius; 01-50% chance combustibles catch fire', 1, 'Two miles (3.2 km)', 'One or two at a time', 'Four, one per launcher; another four (eight total) are usually carried in the forward compartment in the trailer hitch', NULL, 'Explosive heat missiles in turret-style launchers on the sides, front and rear behind the wheels. Primary purpose anti-aircraft and artillery, secondary defense and troop support.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('tw-ram-rocket-wagon');
SELECT 'their 6 locations are in' AS assertion, count(*) AS got, 6 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('tw-ram-rocket-wagon');
SELECT 'their 3 weapon entries are in' AS assertion, count(*) AS got, 3 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('tw-ram-rocket-wagon');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('tw-ram-rocket-wagon') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~534-siege-on-tolkeen-1-ram-rocket-wagon.sql');
