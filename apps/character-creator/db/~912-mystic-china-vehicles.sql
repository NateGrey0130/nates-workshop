-- Mystic China: mountain bicycle, junk and cargo aircraft (p.28)
-- 3 vehicle rows, with 0 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~912-mystic-china-vehicles.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Mystic China (1995, slug mystic-china), read off a render of printed 28 (cache
-- p029). The page prints a price and at most a capacity for each, so A.R., S.D.C.,
-- speed and crew are NULL. The other 14 machines on the page are not repeated: the
-- survey's false gaps table names the row each one matches.
-- The Cargo Aircraft is not Ninjas & Superspies' Twin Engine (large), which hauls
-- 50 tons and costs $15 million.
-- Three of the 14 (Street Bicycle, Rowboat, Ocean-Going Sailboat or Yacht) match
-- rifts and dead-reign rows only, which this system does not reach.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('mountain-bicycle', 'Mountain Bicycle', 'ninjas-and-superspies', 'vehicle', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1000, '$ is the US price; 2,500 yuan in mainland China, HK$5,900 in Hong Kong', 'For getting around cities, cross-country travel and rugged terrain. The book prints a price and no statistics.', 'Mystic China p.28'),
  ('junk-or-small-cargo-ship', 'Junk or Small Cargo Ship', 'ninjas-and-superspies', 'ship', NULL, 'Over 20 people, plus major cargo', NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1000000, '$ is the US price; 1,400,000 yuan in mainland China, HK$5,500,000 in Hong Kong', 'A junk (sailing vessel) or small cargo ship, enough for a major expedition. The book prints a price and capacity and no other statistics.', 'Mystic China p.28'),
  ('cargo-aircraft', 'Cargo Aircraft', 'ninjas-and-superspies', 'vehicle', NULL, 'A large group with gear, or up to 6 tons (5440 kg) of cargo', NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 350000, '$ is the US price; 700,000 yuan in mainland China, HK$2,100,000 in Hong Kong. Broken down, well-used ones cost much less', 'A large twin-engine propeller airplane. The book prints a price and capacity and no other statistics.', 'Mystic China p.28');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 3 machines are in' AS assertion, count(*) AS got, 3 AS want
  FROM vehicles WHERE slug IN ('mountain-bicycle', 'junk-or-small-cargo-ship', 'cargo-aircraft');
SELECT 'their 0 locations are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('mountain-bicycle', 'junk-or-small-cargo-ship', 'cargo-aircraft');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('mountain-bicycle', 'junk-or-small-cargo-ship', 'cargo-aircraft');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('mountain-bicycle', 'junk-or-small-cargo-ship', 'cargo-aircraft') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~912-mystic-china-vehicles.sql');
