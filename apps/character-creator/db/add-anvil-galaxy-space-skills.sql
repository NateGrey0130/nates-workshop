-- Two space skills the Anvil Galaxy classes name, from China 2's skill list pp.11-12
-- 2 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/add-anvil-galaxy-space-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Space: Contacts', 'Technical', 6, NULL, 2, '["rifts"]', 'import', 'Rifts World Book 25: China 2 p.12', 'Printed as Space Contacts, under Technical Skills in the skill list.', NULL, NULL),
  ('Ship to Ship Combat', 'Military', 25, NULL, 5, '["rifts"]', 'import', 'Rifts World Book 25: China 2 p.11', 'Under Military Skills in the skill list.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 2 skills rows are in' AS assertion, count(*) AS got, 2 AS want
  FROM skills WHERE name IN ('Space: Contacts', 'Ship to Ship Combat') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('add-anvil-galaxy-space-skills.sql');
