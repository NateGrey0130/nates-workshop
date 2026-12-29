-- `skills.source` for the two skills fix-long-bowman.sql creates, repeated
-- after the rows exist.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
-- backfill-skill-provenance.sql was written to replace the book name that
-- fix-long-bowman.sql put in `source` on 'W.P. Targeting' and 'Language:
-- Native Tongue'. It sorts BEFORE that file, so on a rebuild it matches
-- nothing and both rows keep 'palladium-fantasy-core'. Production ran the two
-- in the order they were written and already holds 'manual' on both.
--
-- `source` ONLY. The older script also wrote `source_book`, and repeating that
-- here would undo the citation
-- zzzzzzzzzzzzzzzzz-f103-wp-targeting-provenance.sql gives W.P. Targeting.
--
-- Guarded on the wrong value, so it is a no-op in production and on a re-run.
UPDATE skills
   SET source = 'manual'
 WHERE source = 'palladium-fantasy-core';

-- Read the result back rather than trusting the exit code.
SELECT 'no skill carries a book name in source' AS assertion, count(*) AS got, 0 AS want
  FROM skills
 WHERE source = 'palladium-fantasy-core';

SELECT 'both Long Bowman skills are manual' AS assertion, count(*) AS got, 2 AS want
  FROM skills
 WHERE name IN ('W.P. Targeting', 'Language: Native Tongue') AND source = 'manual';

SELECT 'and W.P. Targeting keeps its citation' AS assertion, count(*) AS got, 1 AS want
  FROM skills
 WHERE name = 'W.P. Targeting' AND source_book = 'Rifts Ultimate Edition p.328';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~932-skills-source-after-long-bowman.sql');
