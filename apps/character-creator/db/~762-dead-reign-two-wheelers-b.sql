-- Dead Reign: cruisers, a chopper, a bobber, enduros and dirt bikes, printed 123-124.
-- 9 vehicle rows, with 18 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~762-dead-reign-two-wheelers-b.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Production held none of these 9 names in vehicles on 2026-12-22 (catalog-diff
-- --remote, matched 0 missing 9). Near rows read and different: the Heroes
-- Unlimited and Nightbane Motorcycle - Light, Medium and Heavy are generic
-- classes, and Rifts' Wildcat ORM-108 Off-Road Dirt Bike is another machine.
-- Everything is S.D.C. (is_mega_damage 0). The low end of a cost range or of an
-- open "+" cost is stored, the printed form is in cost_note. No A.R. and no range
-- is printed, so ar is NULL and the mpg and tank are in the description. A weight
-- is printed only by kind (Harleys and street cruisers, enduros), so the other
-- five rows have none. The Sportster prints its mileage as "50 mph". Every figure
-- was read off page renders of cache p124-p125 (folios 123 and 124 confirmed) and
-- agrees with the text layer.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('harley-davidson-xl1200r-sportster', 'Harley Davidson XL1200R Sportster', 'dead-reign', 'vehicle', 'One', 'One', '110 mph (176 km)', NULL, NULL, NULL, '800-1,300 lbs (360-585 kg), the range printed for Harleys and street cruisers', 250, 0, NULL, 8000, '$8,000+, pre-apocalypse dollars', 'Street cruiser, printed 123. Manufacturer: Harley Davidson Motorcycle. Fuel economy: 50 mpg (80 km; the unit is misprinted as mph). Fuel tank: 4.5 gallons (17 liters). Bonuses and penalties: -5% with a passenger, +5% on stability rolls. Cargo: 300 lbs (135 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). No A.R. is printed.', 'Dead Reign p.123'),
  ('honda-goldwing', 'Honda Goldwing', 'dead-reign', 'vehicle', 'One', 'One', '115 mph (184 km)', NULL, NULL, NULL, NULL, 350, 0, NULL, 20000, '$20,000+, pre-apocalypse dollars', 'Touring bike, printed 123. Manufacturer: Honda Motor Corporation. Fuel economy: 50 mpg (80 km). Fuel tank: 6.6 gallons (25 liters). Bonuses and penalties: -25% to off road maneuvering, +5% to high speed maneuvering, +5% on stability rolls. Gives the rider partial cover from attacks. Cargo: 600 lbs (270 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). No A.R. is printed.', 'Dead Reign p.123'),
  ('honda-cb750-chopper', 'Honda CB750 Chopper', 'dead-reign', 'vehicle', 'One', NULL, '90 mph (144 km)', NULL, NULL, NULL, NULL, 150, 0, NULL, 6000, '$6,000-$10,000, pre-apocalypse dollars', 'Chopper, printed 123. Manufacturer: Honda Motor Corporation/Custom. Fuel economy: 35 mpg (56 km). Fuel tank: 3 gallons (11.3 liters). Penalties: -20% to off road maneuvering, -10% to high speed maneuvering, -10% with a passenger (though the crew is printed as one). All choppers: -5% to the piloting skill, -15% to stunts and maneuvering, and noisy. Cargo: 100 lbs (45 kg) in addition to the rider without penalty (90 lbs/40.5 kg is printed for choppers in general); -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). No A.R. is printed.', 'Dead Reign p.123'),
  ('1934-indian-401-bobber', '1934 Indian 401 Bobber', 'dead-reign', 'vehicle', 'One', NULL, '110 mph (176 km)', NULL, NULL, NULL, NULL, 200, 0, NULL, 20000, '$20,000+, pre-apocalypse dollars', 'Bobber, printed 123. Manufacturer: Indian Motorcycles. Fuel economy: 40 mpg (64 km). Fuel tank: 5 gallons (18.9 liters). Bonuses: none. Cargo: 200 lbs (90 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). No A.R. is printed.', 'Dead Reign p.123'),
  ('klr-650', 'KLR 650', 'dead-reign', 'vehicle', 'One', 'One', '85 mph (136 km)', NULL, NULL, NULL, 'Under 500 lbs (225 kg), the figure printed for all enduros', 200, 0, NULL, 6000, '$6,000-$7,000, pre-apocalypse dollars', 'Enduro/dual sport motorcycle, printed 123-124. Manufacturer: Kawasaki Motors Corporation. Fuel economy: 45 mpg (72 km). Fuel tank: 6.1 gallons (23 liters). Bonuses and penalties: +10% to off road maneuvering, -10% to high speed maneuvering, -5% with a passenger. Cargo: 200 lbs (90 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). Most enduros can be adjusted to run on other fuels, from kerosene to grain alcohol. A military diesel version gets over 100 miles to the gallon. No A.R. is printed.', 'Dead Reign p.123-124'),
  ('dr-650', 'DR 650', 'dead-reign', 'vehicle', 'One', 'One', '80 mph (128 km)', NULL, NULL, NULL, 'Under 500 lbs (225 kg), the figure printed for all enduros', 150, 0, NULL, 5300, '$5,300, pre-apocalypse dollars', 'Enduro/dual sport motorcycle, printed 124. Manufacturer: Suzuki Motorcycle Company. Fuel economy: 55 mpg (88 km). Fuel tank: 3.1 gallons (11.7 liters). Bonuses and penalties: +10% to off road maneuvering, -10% to high speed maneuvering, -10% with a passenger. Cargo: 150 lbs (67.5 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). Most enduros can be adjusted to run on other fuels, from kerosene to grain alcohol. No A.R. is printed.', 'Dead Reign p.124'),
  ('bmw-f-650-gs', 'BMW F 650 GS', 'dead-reign', 'vehicle', 'One', 'One', '100 mph (160 km)', NULL, NULL, NULL, 'Under 500 lbs (225 kg), the figure printed for all enduros', 200, 0, NULL, 8100, '$8,100, pre-apocalypse dollars', 'Enduro/dual sport motorcycle, printed 124. Manufacturer: BMW Motorcycle Division. Fuel economy: 50 mpg (80 km). Fuel tank: 4 gallons (15 liters). Bonuses and penalties: +5% to off road maneuvering, -5% to high speed maneuvering, -5% with a passenger. Cargo: 150 lbs (67.5 kg) without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). Most enduros can be adjusted to run on other fuels, from kerosene to grain alcohol. No A.R. is printed.', 'Dead Reign p.124'),
  ('ktm-450-exc', 'KTM 450 EXC', 'dead-reign', 'vehicle', 'One', 'One', '85 mph (136 km)', NULL, NULL, NULL, NULL, 90, 0, NULL, 7500, '$7,500, pre-apocalypse dollars', 'Dirt bike (competition off road), printed 124. Manufacturer: KTM North America. Fuel economy: 85 mpg (136 km). Fuel tank: 2.38 gallons (9 liters). Bonuses and penalties: +20% to off road maneuvering, -10% to high speed maneuvering, -15% with a passenger. Cargo: 100 lbs (45 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). Dirt bikes are loud and poorly lit; most are two-stroke and need oil mixed into the gas or the engine seizes. No A.R. is printed.', 'Dead Reign p.124'),
  ('honda-250', 'Honda 250', 'dead-reign', 'vehicle', 'One', 'One', '60 mph (96 km)', NULL, NULL, NULL, NULL, 90, 0, NULL, 4000, '$4,000, pre-apocalypse dollars', 'Dirt bike (competition off road), printed 124. Manufacturer: Honda Motor Corporation. Fuel economy: 40 mpg (64 km). Fuel tank: 2.1 gallons (7.9 liters). Bonuses and penalties: +20% to off road maneuvering, -5% to high speed maneuvering, -15% with a passenger. Cargo: 140 lbs (63 kg) in addition to the rider without penalty; -10% to the piloting skill per 50 lbs (22.5 kg) over the limit (the general rule on printed 122). Dirt bikes are loud and poorly lit; most are two-stroke and need oil mixed into the gas or the engine seizes. No A.R. is printed.', 'Dead Reign p.124');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('harley-davidson-xl1200r-sportster', 'Tires (2)', 20, 'Each.', 1),
  ('harley-davidson-xl1200r-sportster', 'Main Body', 250, NULL, 2),
  ('honda-goldwing', 'Tires (2)', 25, 'Each.', 1),
  ('honda-goldwing', 'Main Body', 350, NULL, 2),
  ('honda-cb750-chopper', 'Tires (2)', 15, 'Printed without "each".', 1),
  ('honda-cb750-chopper', 'Main Body', 150, NULL, 2),
  ('1934-indian-401-bobber', 'Tires (2)', 20, 'Printed without "each".', 1),
  ('1934-indian-401-bobber', 'Main Body', 200, NULL, 2),
  ('klr-650', 'Tires (2)', 20, 'Printed without "each".', 1),
  ('klr-650', 'Main Body', 200, NULL, 2),
  ('dr-650', 'Tires (2)', 15, 'Each.', 1),
  ('dr-650', 'Main Body', 150, NULL, 2),
  ('bmw-f-650-gs', 'Tires (2)', 20, 'Each.', 1),
  ('bmw-f-650-gs', 'Main Body', 200, NULL, 2),
  ('ktm-450-exc', 'Tires (2)', 10, 'Each.', 1),
  ('ktm-450-exc', 'Main Body', 90, NULL, 2),
  ('honda-250', 'Tires (2)', 8, 'Each.', 1),
  ('honda-250', 'Main Body', 90, NULL, 2);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 9 machines are in' AS assertion, count(*) AS got, 9 AS want
  FROM vehicles WHERE slug IN ('harley-davidson-xl1200r-sportster', 'honda-goldwing', 'honda-cb750-chopper', '1934-indian-401-bobber', 'klr-650', 'dr-650', 'bmw-f-650-gs', 'ktm-450-exc', 'honda-250');
SELECT 'their 18 locations are in' AS assertion, count(*) AS got, 18 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('harley-davidson-xl1200r-sportster', 'honda-goldwing', 'honda-cb750-chopper', '1934-indian-401-bobber', 'klr-650', 'dr-650', 'bmw-f-650-gs', 'ktm-450-exc', 'honda-250');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('harley-davidson-xl1200r-sportster', 'honda-goldwing', 'honda-cb750-chopper', '1934-indian-401-bobber', 'klr-650', 'dr-650', 'bmw-f-650-gs', 'ktm-450-exc', 'honda-250');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('harley-davidson-xl1200r-sportster', 'honda-goldwing', 'honda-cb750-chopper', '1934-indian-401-bobber', 'klr-650', 'dr-650', 'bmw-f-650-gs', 'ktm-450-exc', 'honda-250') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~762-dead-reign-two-wheelers-b.sql');
