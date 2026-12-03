-- Skraypers: the Tandori Serpent's Tongue EVA body armor (printed 63-64).
-- 1 gear row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~411-skraypers-tandori-body-armor.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('tandori-serpents-tongue-eva-body-armor', 'Tandori Serpent''s Tongue EVA Body Armor', 'rifts', 'armor', 40, 500000, '500,000 Tandori credits/dollars; excellent availability to Tandori, very poor for others. The detachable jet pack is another 500,000 Tandori credits, and may be available upon assignment.', NULL, 0, NULL, NULL, NULL, NULL, NULL, 80, 'The all-purpose Tandori military body armor: lightweight mega-damage padding, ceramic, metal and material bonded on a molecular level over an exoskeleton that answers the wearer''s body movements and voice. A complete environmental system like a spacesuit, with air filters, circulation, cooling and an independent air supply. The book prints Heroes Unlimited figures of A.R. 17 and 160 S.D.C. beside the Rifts 80 M.D.C. stored here. Exoskeleton augmentation: +6 to P.S., +11 to Spd., +10 feet (3 m) to leaps, +10% to climb skill, and fatigue at half the normal rate. Very good mobility, no penalties for Tandori (-10% for any other humanoid race); takes twice as long as normal to suit up. Colors various, light and dark grey, silver, black and camouflage most popular. Special systems: voice-activated sensor response, multi-screen HUD, wide and narrow band radio and a language translator in the helmet, an on-board computer with voice and video imaging (compass, calendar, calculator, clock), a computerized damage warning system, a bio-monitor, a computer and video interface through a universal adaptor concealed in the forearm, a laser distancer (1000 ft/305 m effective, 2000 ft/610 m maximum at a 2D6% margin of error), and laser targeting (+1 to strike with all hand-held and armor weapons to 2000 ft/610 m; 4000 ft maximum with no bonus; the book prints the maximum''s metric as 610 m). In Rifts it has all standard military environmental body armor features, equal to Triax in quality. Accessories: a detachable jet pack (200 mph/321.8 km, 5,000 ft/1524 m altitude, 1000 miles/1600 km range with its cooling periods; it should cool 20 minutes after every three hours, and each hour past three risks burning out, 01-40% +15% per further hour; A.R. 12, 75 S.D.C. or 38 M.D.C., 35 lbs/15.75 kg, no weapons), and robot weapon features up to one hand weapon, one forearm weapon per arm and one back or shoulder weapon.', 'Rifts Dimension Book 4: Skraypers p.63-64', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 gear rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM gear WHERE slug IN ('tandori-serpents-tongue-eva-body-armor') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~411-skraypers-tandori-body-armor.sql');
