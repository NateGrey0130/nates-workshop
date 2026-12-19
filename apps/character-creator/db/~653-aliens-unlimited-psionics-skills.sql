-- Aliens Unlimited: two psionic powers and three space pilot skills (printed 10, 22-23)
-- 3 skills rows, 2 psionic_powers rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~653-aliens-unlimited-psionics-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Aliens Unlimited (1999, the Revised printing): two psionic powers (printed
-- 22-23, cache p023-p024) and three of the five new space skills (printed 10,
-- cache p011), page_offset 1; both folios confirmed on 110 dpi renders.
-- Every skill figure and both Resist figures were read off those renders.
-- Diffed against production (--remote) on 2026-12-19 before drafting: Resist
-- Heat and the three pilot skills are held under no name, nearest or prefixed.
-- Electrokinesis is held (Rifts Ultimate Edition p.178, one power at 2 I.S.P.),
-- so this book's five-ability version is its own row, Electrokinesis (Aliens
-- Unlimited), with the lowest ability cost in isp and the five in isp_note
-- (Nate's ruling, 2026-12-18); the held row is untouched. Resist Cold (Physical)
-- is held (Revised Heroes Unlimited p.133) and gets no row here. Spacecraft
-- Mechanics and Space Fighter are held as Space: Spacecraft Mechanics and Space:
-- Space Fighter; their Heroes Unlimited bases are the next script. The skills
-- are filed under Pilot (the book's heading is Pilot, advanced) and tagged
-- heroes-unlimited. Everything is S.D.C. (system heroes-unlimited).

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Space Transport and Cargo Craft', 'Pilot', 45, NULL, 5, '["heroes-unlimited"]', 'import', 'Aliens Unlimited p.10', 'Advanced pilot skill for a galactic campaign.', NULL, NULL),
  ('Medium Class Military Vessels', 'Pilot', 35, NULL, 5, '["heroes-unlimited"]', 'import', 'Aliens Unlimited p.10', 'Advanced pilot skill for a galactic campaign: medium military spacecraft.', NULL, NULL),
  ('Large Military Vessels', 'Pilot', 25, NULL, 5, '["heroes-unlimited"]', 'import', 'Aliens Unlimited p.10', 'Advanced pilot skill for a galactic campaign: large military spacecraft.', NULL, NULL);

INSERT OR IGNORE INTO psionic_powers (name, category, isp, isp_note, variant_note, source, source_book, system, range, duration, saving_throw, description, min_tier) VALUES
  ('Electrokinesis (Aliens Unlimited)', 'Super', 2, 'By ability: Electrical Resistance 4; Electrical Discharge 2 per jolt or 2 per melee for the field; Electric Bolt 6; Manipulate Electrical Devices 6; Sense Electricity 2 per two minutes', NULL, 'import', 'Aliens Unlimited p.22-23', 'heroes-unlimited', 'Special (by ability)', 'Special (by ability)', 'Dodge only', 'Mental control and generation of electricity, as five abilities, each with its own range, duration and I.S.P. Electrical Resistance: no damage from currents up to 60,000 volts, half damage from greater voltages, lightning, magical electricity and electricity from super abilities; Range Self, Duration 3 minutes per level. Electrical Discharge: a static jolt or a static field, either a harmless annoyance or 2D6 damage per melee round, the field covering 6 feet (1.8 m) per level; Range touch or within the field, Duration instant; no save except to dodge the jolt or leave the field. Electric Bolt: Range 90 feet (27 m), Duration instant, Damage 4D6, +2 to strike, save by dodge, two bolts per melee. Manipulate Electrical Devices: controls small electrical devices and their functions (switches, volume, channel, speed and the like), sensed rather than seen, up to eight functions per melee round; robots, turbines and similar machines cannot be affected; Range 20 feet (6.1 m) plus 5 feet (1.5 m) per level, Duration 2 minutes per level. Sense Electricity: locates every electrical source in range; Range 40 feet (12 m) plus 5 feet (1.5 m) per level, Duration 2 minutes; base skill 55% plus 5% per level to pinpoint the exact source, and a failed roll detects only 1D6x10% of the sources. A separate row from the Rifts Ultimate Edition Electrokinesis, which is one power at 2 I.S.P.', NULL),
  ('Resist Heat', 'Physical', 2, '2 per 12 degrees F (7 C) above 100 F (38 C); aliens from frozen worlds 2 per 10 degrees F (6 C) above their minimum exposure temperature', NULL, 'import', 'Aliens Unlimited p.23', 'heroes-unlimited', 'Self', '4 hours', 'None', 'Mind over matter: the psionic endures prolonged exposure to hot conditions with no ill effects. The cost rises with the temperature (see the I.S.P. note).', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 3 skills rows are in' AS assertion, count(*) AS got, 3 AS want
  FROM skills WHERE name IN ('Space Transport and Cargo Craft', 'Medium Class Military Vessels', 'Large Military Vessels') AND source_book IS NOT NULL;
SELECT 'all 2 psionic_powers rows are in' AS assertion, count(*) AS got, 2 AS want
  FROM psionic_powers WHERE name IN ('Electrokinesis (Aliens Unlimited)', 'Resist Heat') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~653-aliens-unlimited-psionics-skills.sql');
