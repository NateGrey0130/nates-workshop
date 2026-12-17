-- Rifts Mercenaries: the NE-1000 Modified rifle, NE-C20 camouflage armor and camouflage sheets (printed 124-125)
-- 3 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~563-mercenaries-naruni-gear.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('ne-1000-modified-plasma-ejector-rifle', 'NE-1000 Modified Plasma Ejector Rifle', 'rifts', 'weapon', 22, 36000, 'Black market: 36,000 credits.', '6D6 M.D. per blast', 1, '2,000 feet (610 m) maximum effective', '8 shots from a standard E-clip or 16 from a long E-clip', 'Standard', NULL, NULL, NULL, 'Naruni Enterprises heavy energy rifle that resembles the NE-10 cartridge rifle but runs on energy clips; the modified model is adapted to take Earth-type E-clips. Weight: 22 lbs (10 kg). The unmodified NE-1000 sold in other dimensions reaches 3,000 feet (914 m), fires 30 shots from an NE energy clip and does 1D4x10 M.D. per blast; it is not yet offered on the Earth market, though some sales reps may carry one.', 'Rifts Mercenaries p.124', NULL),
  ('ne-c20-camouflage-variable-armor', 'NE-C20 Camouflage Variable Armor', 'rifts', 'armor', 13, 75000, 'Black market: 75,000 to 100,000 credits depending on the seller and availability. Easy to get from Trader Joe at Robot Control, very hard to find elsewhere.', NULL, 0, NULL, NULL, NULL, NULL, NULL, 80, 'Naruni Enterprises light combat armor with a fiber-optic skin that takes on the predominant color of the surroundings in 1D4 melees (15 to 60 seconds), adding a camouflage pattern of stripes and blotches in woodland. Others are -20% to detect ambush and detect concealment against the wearer; the wearer gets +5% to prowl, and a character without prowl has a 40% chance of going unseen while under cover and not moving. It also masks infrared and thermal emissions: only a 21% chance of showing on thermal systems, and then as an unusual reading. Fair mobility, -5% to prowl. Weight: 13 lbs (5.8 kg).', 'Rifts Mercenaries p.124-125', NULL),
  ('naruni-camouflage-sheets', 'Naruni Camouflage Sheets', 'rifts', 'gear', NULL, 15000, 'Black market: 15,000 credits per 10 square foot (1 square meter) section.', NULL, 0, NULL, NULL, NULL, NULL, NULL, 10, 'Naruni Enterprises fiber-optic chameleon sheets that blend with the surrounding terrain; enough sheets can disguise a tank or giant robot as a hillside or part of a forest, as long as whatever is under them stays still. About 10 M.D.C. of protection, but the chameleon effect is lost as soon as a sheet takes damage. Micro-sensors in the sheet let properly connected vehicles or armor helmets see through it.', 'Rifts Mercenaries p.125', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 3 gear rows are in' AS assertion, count(*) AS got, 3 AS want
  FROM gear WHERE slug IN ('ne-1000-modified-plasma-ejector-rifle', 'ne-c20-camouflage-variable-armor', 'naruni-camouflage-sheets') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~563-mercenaries-naruni-gear.sql');
