-- The nine Civilization Gone occupation packages accept the Masked Lunatic Hero.
-- The Masked Lunatic (In the Face of Death printed 129) takes one Survivor
-- occupation, so each package open to the Survivor is open to him. The core's 42
-- occupations already name him; these nine were written without him. The note
-- beside the list said the Survivor and nothing else, so it changes too.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-occupations-masked-lunatic.sql
--
-- Guarded on both texts it replaces, so a second run is a no-op.

UPDATE imported_classes SET markdown = replace(replace(markdown,
    'only: ["none", "dead-reign-survivor"]',
    'only: ["none", "dead-reign-survivor", "dead-reign-masked-lunatic"]'),
    'rolled on the Survivor O.C.C. and on nothing else.',
    'taken by the Survivor O.C.C. or by the Masked Lunatic Hero, who is built on it (In the Face of Death printed 129), and by nothing else.')
  WHERE class_id IN ('dead-reign-sgp-ex-college-student', 'dead-reign-sgp-ex-factory-worker', 'dead-reign-sgp-ex-firefighter', 'dead-reign-sgp-ex-paramedic', 'dead-reign-sgp-ex-police-detective', 'dead-reign-sgp-ex-police-officer', 'dead-reign-sgp-reformed-hit-man', 'dead-reign-sgp-reformed-thug', 'dead-reign-zombie-killing-maniac')
    AND instr(markdown, 'only: ["none", "dead-reign-survivor"]') > 0
    AND instr(markdown, 'rolled on the Survivor O.C.C. and on nothing else.') > 0;

-- Read-back. Nine rows, each 1 and 1.
SELECT class_id,
       instr(markdown, 'only: ["none", "dead-reign-survivor", "dead-reign-masked-lunatic"]') > 0 AS list_ok,
       instr(markdown, 'or by the Masked Lunatic Hero, who is built on it') > 0 AS note_ok
  FROM imported_classes
  WHERE class_id IN ('dead-reign-sgp-ex-college-student', 'dead-reign-sgp-ex-factory-worker', 'dead-reign-sgp-ex-firefighter', 'dead-reign-sgp-ex-paramedic', 'dead-reign-sgp-ex-police-detective', 'dead-reign-sgp-ex-police-officer', 'dead-reign-sgp-reformed-hit-man', 'dead-reign-sgp-reformed-thug', 'dead-reign-zombie-killing-maniac')
  ORDER BY class_id;

INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-occupations-masked-lunatic.sql');
