-- Through the Glass Darkly: three new Nightbane skills (printed 9-10)
-- 3 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~740-nightbane-through-the-glass-darkly-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Nightbane World Book Three: Through the Glass Darkly (1997) prints four skill
-- descriptions on p.9-10 (cache p010-p011, page_offset 1; folios 9 and 10 read
-- off 150 dpi renders). Diffed against production on 2026-12-22
-- (catalog-diff.mjs --remote --table skills, 539 rows): all four MISSING by name.
-- Hand-checked against the nearest rows:
--   Divination - no held row; Navigation (distance 3) is a different skill.
--   Imitate Voices & Impersonation - combines two held skills (Imitate Voices &
--     Sounds, Impersonation) with figures of its own; a new nightbane row, as
--     the survey recommended and Nate ruled 2026-12-20.
--   Principles of Magic - no held row; Knowledge of Magic (Siege on Tolkeen 1)
--     is a different skill. The core book's magic classes name it, and this
--     book describes it.
--   Sculpting & Whittling - the held Whittling & Sculpting (30% +5%, the same
--     figures): not a new row; see the next script for its alias and tag.
-- Principles of Magic prints three starting figures by who takes it; the row
-- holds the non-mage figure (36% +2%), and the note carries the other two, which
-- a class grant states as its own base. Imitate Voices & Impersonation holds its
-- first figure, as every split skill in the catalog does; its Impersonation
-- paragraph prints "+12% +4%" for an occupation, recorded in the note as printed.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Divination', 'Technical', 24, NULL, 3, '["nightbane"]', 'import', 'Through the Glass Darkly p.9', 'Requires M.E. 13 or higher. One divination method per pick (take again for another); the G.M. rolls it in secret; no reading when stressed, pressured or in pain.', NULL, NULL),
  ('Imitate Voices & Impersonation', 'Espionage', 36, NULL, 4, '["nightbane"]', 'import', 'Through the Glass Darkly p.9', '36%/16% voice and accent / a specific person''s voice. With disguise and intelligence: 16% regional disguise, +12% (as printed) a specific occupation, 10% a specific known person, each +4% per level.', NULL, NULL),
  ('Principles of Magic', 'Technical', 36, NULL, 2, '["nightbane"]', 'import', 'Through the Glass Darkly p.9-10', 'Exclusive to magic O.C.C.s and the Parapsychologist. 36% +2% for non-mages (the Mystic starts as one); 60% +2% for practitioners of magic; the Acolyte starts at 50% +2%.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 3 skills rows are in' AS assertion, count(*) AS got, 3 AS want
  FROM skills WHERE name IN ('Divination', 'Imitate Voices & Impersonation', 'Principles of Magic') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~740-nightbane-through-the-glass-darkly-skills.sql');
