-- Dead Reign: its figures as a note on the 16 vehicles Heroes Unlimited holds
-- 16 vehicles rows, description only.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local  apps/character-creator/db/~860-dead-reign-held-vehicle-notes.sql
--   node scripts/d1-apply.mjs --remote apps/character-creator/db/~860-dead-reign-held-vehicle-notes.sql
--
-- Dead Reign (slug dead-reign, cache page = printed page + 1) prints 25
-- machines on printed 125-126. 16 were already held, citing Revised Heroes
-- Unlimited p.221-223, and a Dead Reign character can reach those rows.
--
-- Ruling (Nate, 2026-12-25): the held rows are kept as they are, and Dead
-- Reign's figures are added as notes. So no figure, cost or source_book is
-- changed. One sentence is appended to each description, giving only the
-- figures that differ. The table has no note column, so the description
-- carries it.
--
-- Guarded: a row whose description already cites Dead Reign is left alone, so
-- a re-run appends nothing.

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 7 and a cost of $18,000 and up.'
 WHERE slug = 'compact' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 8, S.D.C. 360, a speed of 120 mph (192 km) and a cost of $19,000 and up.'
 WHERE slug = 'mid-size' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 8 and a cost of $24,000 and up.'
 WHERE slug = 'full-size-sedan' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 9 and a cost of $48,000 and up.'
 WHERE slug = 'luxury-sedan' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 7, S.D.C. 290 and a cost of $38,000 and up.'
 WHERE slug = 'sports-car' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 9 and a cost of $22,000 and up.'
 WHERE slug = 'mini-van' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 10 and a cost of $20,000 and up.'
 WHERE slug = 'full-size-van' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.125) prints A.R. 9 and a cost of $26,000 and up.'
 WHERE slug = 'jeep-4-wheel-drive' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 8 and a cost of $18,000 and up.'
 WHERE slug = 'small-truck' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 9 and a cost of $29,000 and up.'
 WHERE slug = '16ft-truck-u-haul-type' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 10 and a cost of $45,000 and up.'
 WHERE slug = '24ft-truck-u-haul-type' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 12 and a range of 400 miles (640 km).'
 WHERE slug = 'semi-truck-cab-only' AND source_book = 'Revised Heroes Unlimited p.221'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 7 and a cost of $170,000 and up.'
 WHERE slug = 'single-engine' AND source_book = 'Revised Heroes Unlimited p.222'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 8 and a cost of $280,000 and up.'
 WHERE slug = 'twin-engine' AND source_book = 'Revised Heroes Unlimited p.222'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 9 and a cost of $450,000 and up.'
 WHERE slug = 'small-jet' AND source_book = 'Revised Heroes Unlimited p.222'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

UPDATE vehicles SET description = COALESCE(description, '') ||
  ' Dead Reign (p.126) prints A.R. 16, 200 S.D.C. for each of its two treads and a cost of "Millions".'
 WHERE slug = 'm-48a3-patton-ii' AND source_book = 'Revised Heroes Unlimited p.223'
   AND instr(COALESCE(description, ''), 'Dead Reign (p.') = 0;

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the 16 held vehicles carry the Dead Reign note once' AS assertion, count(*) AS got, 16 AS want
  FROM vehicles
 WHERE slug IN ('compact', 'mid-size', 'full-size-sedan', 'luxury-sedan',
                'sports-car', 'mini-van', 'full-size-van', 'jeep-4-wheel-drive',
                'small-truck', '16ft-truck-u-haul-type', '24ft-truck-u-haul-type', 'semi-truck-cab-only',
                'single-engine', 'twin-engine', 'small-jet', 'm-48a3-patton-ii')
   AND source_book LIKE 'Revised Heroes Unlimited p.%'
   AND length(description) - length(replace(description, 'Dead Reign (p.', '')) = length('Dead Reign (p.');

SELECT 'the held figures are unchanged' AS assertion, count(*) AS got, 3 AS want
  FROM vehicles
 WHERE (slug = 'compact' AND ar = 5 AND cost = 6500)
    OR (slug = 'sports-car' AND ar = 5 AND mdc_main_body = 350 AND cost = 20000)
    OR (slug = 'm-48a3-patton-ii' AND ar = 18 AND cost = 500000);

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~860-dead-reign-held-vehicle-notes.sql');
