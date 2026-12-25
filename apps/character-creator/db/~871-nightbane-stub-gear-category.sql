-- Eleven Nightbane gear stubs are filed under 'gear'.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local  apps/character-creator/db/~871-nightbane-stub-gear-category.sql
--   node scripts/d1-apply.mjs --remote apps/character-creator/db/~871-nightbane-stub-gear-category.sql
--
-- THE CAUSE. The stub INSERT in functions/api/character-creator/_lib/catalog.js
-- named no category, so seven class scripts created these rows with NULL. That
-- INSERT is corrected in the same pull request as this file.
--
-- ~870-sync-nightbane-stub-gear-category.sql made a rebuild hold production's
-- NULL (BOOK-INGEST-AUDIT F105) and left the correction to a script of its own.
-- This is that script, and it MUST sort after ~870, which would undo it.
--
-- 'gear' is what every plain item holds, and what
-- zzzzzzzzzzzzz-f95-gear-repo-vs-live-residue.sql gave the last such stubs. None
-- of the eleven is a weapon, armor or a vehicle. They were the only gear rows in
-- production with no category on 2026-12-25 (--remote).
--
-- Guarded on the category still being NULL.

UPDATE gear SET category = 'gear'
 WHERE category IS NULL
   AND slug IN ('map-making-utensils-nb', 'saddle-nb', 'television-nb',
                'stereo-cd-player-nb', 'pocket-calculator-nb', 'wristwatch-nb',
                'workshop-tools-nb', 'electrical-and-mechanical-components-nb',
                'sculpting-tools-nb', 'books-nb',
                'collection-of-mirrors-lenses-and-crystals-nb');

-- Read the result back.
SELECT 'the 11 Nightbane stubs are filed under gear' AS assertion,
       count(*) AS got, 11 AS want
  FROM gear
 WHERE category = 'gear'
   AND slug IN ('map-making-utensils-nb', 'saddle-nb', 'television-nb',
                'stereo-cd-player-nb', 'pocket-calculator-nb', 'wristwatch-nb',
                'workshop-tools-nb', 'electrical-and-mechanical-components-nb',
                'sculpting-tools-nb', 'books-nb',
                'collection-of-mirrors-lenses-and-crystals-nb');

SELECT 'no gear row is left without a category' AS assertion,
       count(*) AS got, 0 AS want
  FROM gear WHERE category IS NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~871-nightbane-stub-gear-category.sql');
