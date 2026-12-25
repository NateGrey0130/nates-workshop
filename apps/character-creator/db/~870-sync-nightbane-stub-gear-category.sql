-- The repo is brought up to production: gear.category on 11 Nightbane stubs.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local  apps/character-creator/db/~870-sync-nightbane-stub-gear-category.sql
--   node scripts/d1-apply.mjs --remote apps/character-creator/db/~870-sync-nightbane-stub-gear-category.sql
--
-- THE POLICY is BOOK-INGEST-AUDIT F105 (Nate, 2026-09-27): where a rebuild and
-- production disagree on a value, PRODUCTION WINS and the repo is repaired.
-- ~760-sync-repo-to-production-2026-12-22.sql is the precedent. The guard is
-- the rebuild's own value, so IN PRODUCTION THIS CHANGES NOTHING.
--
-- THE CAUSE. Seven class scripts (add-nb-geo-immortal, -hell-rider, -acolyte,
-- -channeller, -cybermage, -fleshsculptor, -mirrormage) create these rows as
-- import stubs, and the stub INSERT names no category. A rebuild runs files in
-- filename order, so zzz-gear-tidy-3-categories.sql, which sorts after them,
-- sweeps every NULL category to 'gear'. Production ran that sweep on
-- 2026-08-25 and the seven scripts on 2026-12-24 (data_script_runs, --remote),
-- so production kept NULL. The same fault as
-- zzzzzzzzzzzzz-f95-gear-repo-vs-live-residue.sql, part one.
--
-- NULL is probably not the value anyone wants: the other gear rows in
-- production all have a category. Giving these one is a separate correction,
-- in both environments, and is not settled here. It has to sort after this file.
--
-- Guarded on the STUB marker too, so a row that has been given real stats keeps
-- the category that came with them.

UPDATE gear SET category = NULL
 WHERE category = 'gear'
   AND description LIKE 'STUB%'
   AND slug IN ('map-making-utensils-nb', 'saddle-nb', 'television-nb',
                'stereo-cd-player-nb', 'pocket-calculator-nb', 'wristwatch-nb',
                'workshop-tools-nb', 'electrical-and-mechanical-components-nb',
                'sculpting-tools-nb', 'books-nb',
                'collection-of-mirrors-lenses-and-crystals-nb');

-- Read the result back. Only the rows above.
SELECT 'the 11 Nightbane stubs hold no category, as in production' AS assertion,
       count(*) AS got, 11 AS want
  FROM gear
 WHERE category IS NULL
   AND slug IN ('map-making-utensils-nb', 'saddle-nb', 'television-nb',
                'stereo-cd-player-nb', 'pocket-calculator-nb', 'wristwatch-nb',
                'workshop-tools-nb', 'electrical-and-mechanical-components-nb',
                'sculpting-tools-nb', 'books-nb',
                'collection-of-mirrors-lenses-and-crystals-nb');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~870-sync-nightbane-stub-gear-category.sql');
