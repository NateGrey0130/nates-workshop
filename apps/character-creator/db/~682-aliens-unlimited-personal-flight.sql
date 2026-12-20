-- Aliens Unlimited: the worn personal flight items (printed 199-200)
-- 5 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~682-aliens-unlimited-personal-flight.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Production held none of these 5 slugs or names on 2026-12-20 (catalog-diff --remote,
-- and a name sweep over jet pack, jet boot, gravity, flight and flying). The held
-- jet-pack (Revised Heroes Unlimited p.219) prints 80 mph, 300 ft, 100 S.D.C. and
-- $80,000, so the Detachable Jet Pack is a different item under its own printed name.
-- The jet pack's three speed models are one row: the standard model's price is stored,
-- the other two are in cost_note. The A.R. and S.D.C. of the pack, the boots and the
-- disks are the device's own and sit in the description, not the columns, as they do
-- not protect the wearer; the Antigravity Suit's do, so it is armor with A.R. 8, 30 S.D.C.
-- The jewelry and the suit are priced apart, so they are two rows. Printed 199-200 are
-- cache p200-p201, neither welded nor glyph-corrupt.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('detachable-jet-pack', 'Detachable Jet Pack', 'heroes-unlimited', 'gear', NULL, 28000, 'galactic credits for the standard model; the medium fast model is 40,000 and the fast model 60,000; built into a suit of armor for 1,000 credits more', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Small strap-on jet pack giving limited flight. The pack itself is typically A.R. 10, 50 S.D.C. Speed by model: standard 90 mph (144 km), medium fast 100 to 140 mph (160 to 224 km), fast 150 to 220 mph (240 to 352 km). Hovers 3 to 600 feet (0.9 to 183 m) above the ground, +2 to dodge, range 800 miles (1280 km). Not the Revised Heroes Unlimited Jet Pack, which prints different figures and price.', 'Aliens Unlimited p.199', NULL),
  ('micro-jet-boots', 'Micro-Jet Boots', 'heroes-unlimited', 'gear', NULL, 45000, 'galactic credits and up, for the boots alone', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Hard armor boots with several small angled propulsion jets: compact, inexpensive hover transportation that leaves the wearer fully exposed to the elements. Most are sold with an EBA suit. Boots alone: A.R. 6, 40 S.D.C., speed 65 mph (104 km), hover 3 to 500 feet (0.9 to 153 m) above the ground, +3 to dodge, range 200 miles (320 km).', 'Aliens Unlimited p.199', NULL),
  ('antigravity-disks', 'Antigravity Disks', 'heroes-unlimited', 'gear', NULL, 50000000, 'galactic credits and up; voice-activated controls cost 1,000 credits more', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Antigravity units of any geometric shape, typically 10 inches (0.27 m) across, worn on the chest, back or feet; hand controls, or voice-activated models. Carries about 1,000 pounds at most. A.R. 5, 40 S.D.C., typical speed 90 to 160 mph (144 to 256 km), unlimited altitude (can leave a planet''s gravity and fly in outer space), +3 to dodge, unlimited range.', 'Aliens Unlimited p.199', NULL),
  ('antigravity-jewelry', 'Antigravity Jewelry', 'heroes-unlimited', 'gear', NULL, 50000000, 'galactic credits and up, the price of an antigravity disk, plus the jewelry itself (a few thousand to millions of credits by its materials and gems)', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'An antigravity disk worked into jewelry, usually a bracelet, belt buckle or necklace. Same stats as the Antigravity Disks: A.R. 5, 40 S.D.C., speed 90 to 160 mph (144 to 256 km), unlimited altitude and range, +3 to dodge.', 'Aliens Unlimited p.200', NULL),
  ('antigravity-suit', 'Antigravity Suit', 'heroes-unlimited', 'armor', NULL, 55000000, 'galactic credits and up', NULL, 0, NULL, NULL, NULL, 8, 30, NULL, 'Body suit resembling the FAS armor, interwoven with antigravity circuits whose field propels the wearer and holds him aloft. Comfortable under armor and gives some basic protection itself. Speed and altitude as the Antigravity Disks: 90 to 160 mph (144 to 256 km), unlimited altitude.', 'Aliens Unlimited p.200', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 gear rows are in' AS assertion, count(*) AS got, 5 AS want
  FROM gear WHERE slug IN ('detachable-jet-pack', 'micro-jet-boots', 'antigravity-disks', 'antigravity-jewelry', 'antigravity-suit') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~682-aliens-unlimited-personal-flight.sql');
