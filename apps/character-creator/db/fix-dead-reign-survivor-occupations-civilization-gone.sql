-- The Survivor may take the nine occupation packages of Dead Reign Sourcebook 1:
-- Civilization Gone (p.20-22, 30-33). Sorts after add-dead-reign-survivor-class.sql,
-- which writes the list this extends. They go at the FRONT of the list: the
-- scripts that add the core occupations key on its end, and must still match
-- whichever is applied first. Guarded, so a re-run is a no-op.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-survivor-occupations-civilization-gone.sql

UPDATE imported_classes SET markdown = replace(markdown, 'only: ["dead-reign-commercial-illustrator"', 'only: ["dead-reign-sgp-ex-college-student", "dead-reign-sgp-ex-factory-worker", "dead-reign-sgp-ex-firefighter", "dead-reign-sgp-ex-paramedic", "dead-reign-sgp-ex-police-detective", "dead-reign-sgp-ex-police-officer", "dead-reign-sgp-reformed-hit-man", "dead-reign-sgp-reformed-thug", "dead-reign-zombie-killing-maniac", "dead-reign-commercial-illustrator"')
 WHERE class_id = 'dead-reign-survivor' AND instr(markdown, 'only: ["dead-reign-commercial-illustrator"') > 0;

-- Expect 1 and 1.
SELECT instr(markdown, '"dead-reign-sgp-ex-college-student"') > 0 AS has_first,
       instr(markdown, '"dead-reign-zombie-killing-maniac"') > 0 AS has_last
  FROM imported_classes WHERE class_id = 'dead-reign-survivor';

INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-survivor-occupations-civilization-gone.sql');
