-- Rifts Coalition Wars: Siege on Tolkeen 1 - Sedition: the Knowledge of Magic skill (p.25)
-- 1 skills row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~535-siege-on-tolkeen-1-knowledge-of-magic.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Knowledge of Magic', 'Technical', 20, NULL, 5, '["rifts"]', 'import', 'Rifts Coalition Wars: Siege on Tolkeen 1 - Sedition p.25', 'Printed as Knowledge of Magic (for military applications): 20%/5% +5% per level. The first figure covers most uses - recognizing practitioners of magic by insignia, symbols and dress, and knowing what each kind of practitioner''s power centers on; the second is identifying magic items, components, circles and symbols with certainty. A special additional skill for combat troops on the Tolkeen front (CS and mercenaries in CS hire), and open to any O.C.C. or R.C.C. who regularly fights practitioners or creatures of magic; either way it carries a +10% skill bonus, stated here and not added to the base. A different skill from Lore: Magic.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 skills rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM skills WHERE name IN ('Knowledge of Magic') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~535-siege-on-tolkeen-1-knowledge-of-magic.sql');
