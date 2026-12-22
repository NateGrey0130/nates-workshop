-- Fear the Reaper: the eleven civilian boats and vehicles, printed 40 and 43-44.
-- 11 vehicle rows, with 3 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~699-dead-reign-fear-the-reaper-vehicles.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Production held none of these 11 names in vehicles, nor these slugs, on
-- 2026-12-21 (catalog-diff --remote, matched 0 missing 11); its near names are
-- Rifts M.D.C. designs (Bronco Scooter, Legion 2/20 Snowmobile, CS Navy Jet Ski)
-- and the HU/Nightbane S.C.U.B.A. Scooter, different machines. Everything is
-- S.D.C. (is_mega_damage 0); a price is pre-apocalypse dollars, the low end of
-- a printed range in cost and the range in cost_note. Three boats print S.D.C.
-- as a roll (1D4x100, 1D6x100, 2D6x100): mdc_main_body is NULL and the roll is
-- the Main Body location's mdc_note, as ruled 2026-12-20. The Life Raft/Lifeboat
-- stores the raft's A.R. 7 and S.D.C. 20; the lifeboat's A.R. 8 and S.D.C. 30
-- are in its description. The six motorcycle types (printed 39-40) print no
-- stats and are not here. Figures read off the text layer of cache p041,
-- p044-p045 (folio 40 confirmed on p041).

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('scooter-moped', 'Scooter/Moped', 'dead-reign', 'vehicle', 'Rider', '1-2 intended, 2 maximum', '55 mph (88 km); 35 mph (56 km) with a passenger', NULL, NULL, NULL, NULL, 90, 0, 7, 600, '$600 and up, pre-apocalypse dollars', 'Basic scooter or moped stats, printed 40. Range: 200 miles (320 km). Too slow and light to keep up with a motorcycle pack.', 'Fear the Reaper p.40'),
  ('snowmobile', 'Snowmobile', 'dead-reign', 'vehicle', 'Driver', '1-2 intended, 3 maximum', '75 mph (120 km), on snow and ice; virtually unusable on clear roads', NULL, NULL, NULL, NULL, 150, 0, 7, 5000, '$5,000 and up, pre-apocalypse dollars', 'Basic snowmobile stats, printed 40. Range: 100 miles (160 km). Useful only in snow, a few months of the year.', 'Fear the Reaper p.40'),
  ('life-raft-lifeboat', 'Life Raft/Lifeboat', 'dead-reign', 'ship', NULL, '4-10, by size', NULL, NULL, '10 mph (16 km) for a lifeboat with a motor; a life raft drifts with the tide or is paddled', NULL, NULL, 20, 0, 7, 500, '$500-$2,000 for a life raft, double for a lifeboat; pre-apocalypse dollars', 'Boats and ships, printed 43. The stored A.R. 7 and S.D.C. 20 are a life raft''s; a lifeboat is A.R. 8, S.D.C. 30. Range: 72 miles (115 km) under motor; unlimited adrift.', 'Fear the Reaper p.43'),
  ('small-canoe-kayak', 'Small Canoe/Kayak', 'dead-reign', 'ship', NULL, '1-2', NULL, NULL, '4 mph (6.4 km)', NULL, NULL, 30, 0, 7, 300, '$300-$1,000, pre-apocalypse dollars', 'Boats and ships, printed 43. Range: unlimited.', 'Fear the Reaper p.43'),
  ('large-canoe-rowboat', 'Large Canoe/Rowboat', 'dead-reign', 'ship', NULL, '2-5', NULL, NULL, '3 mph (4.8 km); 10 mph (16 km) with an outboard motor', NULL, NULL, 40, 0, 6, 500, '$500-$2,000, pre-apocalypse dollars', 'Boats and ships, printed 43. Range: 72 miles (115 km) under motor; unlimited when rowed.', 'Fear the Reaper p.43'),
  ('jet-ski', 'Jet Ski', 'dead-reign', 'ship', NULL, '1-3', NULL, NULL, '45 mph (72 km)', NULL, NULL, 100, 0, 7, 5000, '$5,000-$20,000 and up, pre-apocalypse dollars', 'Boats and ships, printed 43. Range: 100 miles (160 km).', 'Fear the Reaper p.43'),
  ('cabin-cruiser', 'Cabin Cruiser', 'dead-reign', 'ship', NULL, '4-8', NULL, NULL, '35 mph (56 km)', NULL, NULL, NULL, 0, 8, 10000, '$10,000-$15,000 and up, pre-apocalypse dollars', 'Boats and ships, printed 43. S.D.C. is printed as a roll (see the Main Body location). Range: 150 miles (240 km).', 'Fear the Reaper p.43'),
  ('small-sailboat', 'Small Sailboat', 'dead-reign', 'ship', NULL, '4-8', NULL, NULL, '10 mph (16 km)', NULL, NULL, NULL, 0, 8, 3000, '$3,000-$35,000 and up, pre-apocalypse dollars', 'Boats and ships, printed 43. S.D.C. is printed as a roll (see the Main Body location). Range: 72 miles (115 km) on an optional outboard engine; unlimited under sail.', 'Fear the Reaper p.43'),
  ('large-sailboat-yacht', 'Large Sailboat/Yacht', 'dead-reign', 'ship', 'Minimum of four to run the ship', '10-12', NULL, NULL, '8-10 mph (12.8 to 16 km)', NULL, NULL, NULL, 0, 9, 40000, '$40,000-$250,000 and more by size and luxury, pre-apocalypse dollars', 'Boats and ships, printed 43-44. S.D.C. is printed as a roll (see the Main Body location). Range: 120 miles (192 km) on an optional outboard or built-in engine; unlimited under sail.', 'Fear the Reaper p.43-44'),
  ('cargo-freighter', 'Cargo Freighter', 'dead-reign', 'ship', 'Minimum of ten to run the ship', '50-100', NULL, NULL, '22 mph (35 km)', NULL, NULL, 8000, 0, 12, 15000000, '$15 million and up, pre-apocalypse dollars', 'Boats and ships, printed 44. Range: 1,000+ miles (1,600+ km).', 'Fear the Reaper p.44'),
  ('cruise-ship-super-freighter', 'Cruise Ship/Super-Freighter', 'dead-reign', 'ship', 'Skeleton crew of 20-30 minimum; full crew 1,000-1,800', '50-100 on a super-freighter; up to 5,000 on a cruise ship, 3,000-4,000 most common', NULL, NULL, '22 mph (35 km) for a cruise ship; 18 mph (29 km) for a supertanker or super-freighter', NULL, NULL, 12000, 0, 12, 100000000, '$100 million and up, pre-apocalypse dollars', 'Boats and ships, printed 44. Range: 1,000+ miles (1,600+ km).', 'Fear the Reaper p.44');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('cabin-cruiser', 'Main Body', NULL, '1D4x100 S.D.C., as printed', 1),
  ('small-sailboat', 'Main Body', NULL, '1D6x100 S.D.C., as printed', 1),
  ('large-sailboat-yacht', 'Main Body', NULL, '2D6x100 S.D.C., as printed', 1);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 11 machines are in' AS assertion, count(*) AS got, 11 AS want
  FROM vehicles WHERE slug IN ('scooter-moped', 'snowmobile', 'life-raft-lifeboat', 'small-canoe-kayak', 'large-canoe-rowboat', 'jet-ski', 'cabin-cruiser', 'small-sailboat', 'large-sailboat-yacht', 'cargo-freighter', 'cruise-ship-super-freighter');
SELECT 'their 3 locations are in' AS assertion, count(*) AS got, 3 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('scooter-moped', 'snowmobile', 'life-raft-lifeboat', 'small-canoe-kayak', 'large-canoe-rowboat', 'jet-ski', 'cabin-cruiser', 'small-sailboat', 'large-sailboat-yacht', 'cargo-freighter', 'cruise-ship-super-freighter');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('scooter-moped', 'snowmobile', 'life-raft-lifeboat', 'small-canoe-kayak', 'large-canoe-rowboat', 'jet-ski', 'cabin-cruiser', 'small-sailboat', 'large-sailboat-yacht', 'cargo-freighter', 'cruise-ship-super-freighter');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('scooter-moped', 'snowmobile', 'life-raft-lifeboat', 'small-canoe-kayak', 'large-canoe-rowboat', 'jet-ski', 'cabin-cruiser', 'small-sailboat', 'large-sailboat-yacht', 'cargo-freighter', 'cruise-ship-super-freighter') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~699-dead-reign-fear-the-reaper-vehicles.sql');
