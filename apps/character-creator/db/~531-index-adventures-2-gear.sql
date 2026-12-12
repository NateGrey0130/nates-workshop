-- Rifts Index & Adventures, Volume Two - adventure gear
-- 5 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~531-index-adventures-2-gear.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Rifts Index & Adventures, Volume Two: five items of gear from its adventures. The three pre-Rifts
-- cargo items of printed 92 (a laser pistol, a laser rifle and a medium environmental body armor,
-- priced at their black-market values), the handjaws of printed 128 and the Techno-Wizard ion
-- assault rifle of printed 127. Every figure read off a 150 dpi page render. The book names the
-- cargo items only by type, so the catalog names carry a pre-Rifts police or maker prefix; they
-- are not the catalog's TW Laser Pistol or any other held laser. Handjaws and the ion rifle print
-- no price: cost is NULL, and the ion rifle's printed not-for-sale estimate is in cost_note. Not
-- imported: the dragonmen's armor, broadswords and helms (printed 127), a typed group's kit, and
-- the OBERMAX serum and its container. Diffed against production 2026-12-11: none of the five
-- names or slugs is held. The ~NNN number is provisional, claimed at merge by the shipping row.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('pre-rifts-police-laser-pistol', 'Pre-Rifts Police Laser Pistol', 'rifts', 'weapon', 3, 22000, 'Black market value.', 'Setting one 6D6 S.D.C.; setting two 3D6 M.D.', 1, '1,000 ft (305 m)', '20 shots per clip', 'Standard', NULL, NULL, NULL, 'A pre-Rifts energy pistol from a wrecked ship''s cargo of police and occupation-force weapons, built with one S.D.C. and one mega-damage setting. The book prints it only as Laser Pistol; the police prefix is this catalog''s, to tell it from every other laser pistol (printed 92).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.92', NULL),
  ('pre-rifts-police-laser-rifle', 'Pre-Rifts Police Laser Rifle', 'rifts', 'weapon', 6, 45000, 'Black market value.', 'Setting one 1D6x10 S.D.C.; setting two 6D6 M.D.', 1, '2,000 ft (610 m)', '20 shots per clip', 'Standard', NULL, NULL, NULL, 'A pre-Rifts energy rifle from the same wrecked cargo as the police laser pistol, with one S.D.C. and one mega-damage setting. The book prints it only as Laser Rifle; the police prefix is this catalog''s (printed 92).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.92', NULL),
  ('old-american-empire-medium-environmental-body-armor', 'Old American Empire Medium Environmental Body Armor', 'rifts', 'armor', 10, 42000, 'Black market value.', NULL, 0, NULL, NULL, NULL, NULL, NULL, 65, 'Pre-Rifts police body armor from the same wrecked cargo, made by the Old American Empire: medium, environmental, human-sized, with excellent mobility and no movement penalty. M.D.C. by location: head 30, arms 30, legs 50, main body 65 (the mdc column holds the main body). The book prints it only as Body Armor (printed 92).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.92', NULL),
  ('handjaws', 'Handjaws', 'rifts', 'weapon', NULL, NULL, NULL, 'Up to 1D4 M.D.', 1, '30 ft', NULL, NULL, NULL, NULL, NULL, 'A wrist-gauntlet weapon invented by the mage Carathrax and worn over the whole forearm: the jaws fly out up to 30 ft, clamp on and reel back. Used to disarm (a strike roll against the target''s dodge) or to do damage; a pair can grab and retrieve an object of up to 15 lbs. No price or weight is printed (printed 128).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.128', NULL),
  ('tw-ion-assault-rifle', 'TW Ion Assault Rifle', 'rifts', 'weapon', 8, NULL, 'Not for sale; the book reckons one might fetch upwards of 300,000.', '4D6 M.D.', 1, '2,500 ft (762 m)', 'Unlimited; powered by a Techno-Wizard crystal', NULL, NULL, NULL, NULL, 'The Techno-Wizard ion rifle carried by Carathrax''s dragonmen warriors; it runs off a TW crystal and never needs reloading (printed 127).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.127', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 gear rows are in' AS assertion, count(*) AS got, 5 AS want
  FROM gear WHERE slug IN ('pre-rifts-police-laser-pistol', 'pre-rifts-police-laser-rifle', 'old-american-empire-medium-environmental-body-armor', 'handjaws', 'tw-ion-assault-rifle') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~531-index-adventures-2-gear.sql');
