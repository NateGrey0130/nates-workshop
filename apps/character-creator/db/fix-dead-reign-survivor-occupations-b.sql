-- The Survivor may take the occupations of Dead Reign p.90-93, Hit Man to
-- Groundskeeper. Sorts after add-dead-reign-survivor-class.sql, which writes
-- the list this extends. Guarded on the old end of the list, so a re-run is a
-- no-op.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-survivor-occupations-b.sql

UPDATE imported_classes SET markdown = replace(markdown, '"dead-reign-con-artist"]', '"dead-reign-con-artist", "dead-reign-hit-man", "dead-reign-professional-thief", "dead-reign-thug", "dead-reign-engineer", "dead-reign-entertainer", "dead-reign-factory-worker", "dead-reign-farmer", "dead-reign-firefighter", "dead-reign-housekeeper", "dead-reign-journalist", "dead-reign-groundskeeper"]')
 WHERE class_id = 'dead-reign-survivor' AND instr(markdown, '"dead-reign-con-artist"]') > 0;

-- Expect 1 and 1.
SELECT instr(markdown, '"dead-reign-hit-man"') > 0 AS has_first,
       instr(markdown, '"dead-reign-groundskeeper"') > 0 AS has_last
  FROM imported_classes WHERE class_id = 'dead-reign-survivor';

INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-survivor-occupations-b.sql');
