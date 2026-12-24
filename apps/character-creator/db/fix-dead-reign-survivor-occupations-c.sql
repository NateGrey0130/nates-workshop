-- The Survivor may take the occupations of Dead Reign p.93-96, Medical Doctor to
-- Wait Staff: the last 18 of the 42. Sorts after
-- fix-dead-reign-survivor-occupations-b.sql, which writes the end of the list
-- this extends. Guarded on that end, so a re-run is a no-op.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-survivor-occupations-c.sql

UPDATE imported_classes SET markdown = replace(markdown, '"dead-reign-groundskeeper"]', '"dead-reign-groundskeeper", "dead-reign-medical-doctor", "dead-reign-paramedic", "dead-reign-psychiatrist", "dead-reign-veterinarian", "dead-reign-police-officer", "dead-reign-police-detective", "dead-reign-police-undercover", "dead-reign-police-swat", "dead-reign-private-detective", "dead-reign-professional-driver", "dead-reign-professional-driver-big-rigs", "dead-reign-professional-driver-specialized", "dead-reign-scholar", "dead-reign-store-clerk", "dead-reign-store-retailer", "dead-reign-college-student", "dead-reign-survivalist-militia", "dead-reign-wait-staff"]')
 WHERE class_id = 'dead-reign-survivor' AND instr(markdown, '"dead-reign-groundskeeper"]') > 0;

-- Expect 1 and 1.
SELECT instr(markdown, '"dead-reign-medical-doctor"') > 0 AS has_first,
       instr(markdown, '"dead-reign-wait-staff"') > 0 AS has_last
  FROM imported_classes WHERE class_id = 'dead-reign-survivor';

INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-survivor-occupations-c.sql');
