-- Splicers: the skill gaps described on printed 189-194
-- 5 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~703-splicers-new-skills-a.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Bio-Comms', 'Communications', 45, NULL, 5, '["splicers"]', 'import', 'Splicers p.189', 'Operating the Resistance''s organic thought-reading field radios (Bio-Comms, worn at the temple or neck): procedures, security, signal masking, scrambling, transmission codes, visual signals and Morse code.', NULL, NULL),
  ('Vital Points', 'Espionage', 0, NULL, 0, '["splicers"]', 'import', 'Splicers p.192', 'No percentage printed. May be taken twice: once for machines (robots, drones, vehicles), once for organic foes (humans, Host Armor, War Mounts). Per strike, call ONE of: +3 strike on a Called Shot, +3 disarm, +4 pin/incapacitate, knockout/stun on a natural 16-20 (organic foes only), or a Critical Strike on a natural 18-20. Each use counts as two melee attacks.', NULL, NULL),
  ('Dentistry', 'Medical', 50, NULL, 5, '["splicers"]', 'import', 'Splicers p.192', 'Pulling, drilling and filling teeth, dentures and braces; examines and cleans teeth, antlers, horns and tusks, and can cap them with sheaths, points or blades for up to +2D6 bite damage and 3D6+6 S.D.C. to the teeth.', NULL, NULL),
  ('Blind Fighting', 'Military', 30, NULL, 5, '["splicers"]', 'import', 'Splicers p.193-194', 'On a successful roll the usual -10 for fighting blind drops to -5 to strike, parry, dodge, disarm and pull punch, with +3 to body flip/body block/tackle, +3 pin/incapacitate and +3 entangle; moves at half speed but never falls. A failed roll applies the full -10.', NULL, NULL),
  ('Resist Torture', 'Military', 0, NULL, 0, '["splicers"]', 'import', 'Splicers p.194', 'No percentage printed. +1 to save vs mind control, hypnosis, other psionic attacks and Horror Factor at levels 1, 3, 7, 10 and 14. Anyone interrogating the character is at -20%.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 skills rows are in' AS assertion, count(*) AS got, 5 AS want
  FROM skills WHERE name IN ('Bio-Comms', 'Vital Points', 'Dentistry', 'Blind Fighting', 'Resist Torture') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~703-splicers-new-skills-a.sql');
