-- Revised Ninjas & Superspies: the large twin-engine airplane (p.160)
-- 1 vehicle rows, with 0 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~831-ninjas-and-superspies-airplane.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Revised Ninjas & Superspies (1990, slug ninjas-and-superspies), read off a
-- render of printed 160 (cache p161). The book lists four airplanes; the single
-- engine, the small twin and the small jet are held under heroes-unlimited and
-- nightbane with the same A.R., S.D.C., speed and range. The large twin is not.
-- mdc_main_body holds S.D.C., as is_mega_damage 0 says. The page prints the range
-- as "1500 (2413km)" with no unit on the first figure; 2413 km is 1500 miles.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('twin-engine-large-ns', 'Twin Engine (large)', 'ninjas-and-superspies', 'vehicle', NULL, '60, or 50 tons of cargo', NULL, '300mph (482kmph)', NULL, NULL, NULL, 800, 0, 6, 15000000, '$15 million and up', 'A large twin-engine airplane. Range: 1500 miles (2413km). The book prints a smaller twin engine as a separate line.', 'Ninjas & Superspies p.160');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('twin-engine-large-ns');
SELECT 'their 0 locations are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('twin-engine-large-ns');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('twin-engine-large-ns');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('twin-engine-large-ns') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~831-ninjas-and-superspies-airplane.sql');
