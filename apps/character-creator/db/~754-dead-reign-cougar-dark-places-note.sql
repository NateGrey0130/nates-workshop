-- Dead Reign Sourcebook 2: Dark Places (printed 41) - its Mountain Lion, as a
-- sentence on the Cougar row that Endless Dead (printed 95) already has.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~754-dead-reign-cougar-dark-places-note.sql
--
-- Sorts after ~752-dead-reign-endless-dead-animals.sql, which inserts the Cougar.
--
-- The two books print one animal. H.P., S.D.C., attacks, damage and combat
-- bonuses match; Prowl and the length of a burst of speed do not. Nate ruled on
-- 2026-12-22 that Dead Reign keeps one row, the Cougar, whose block is the
-- fuller, and that the other figures go in a note. No stat changes.

UPDATE creatures
   SET skills_note = skills_note || ' Dark Places p.41 prints the same animal as the Mountain Lion with Prowl 66%, a second Climb figure (89%/60%) and bursts of speed of 1D4 minutes.'
 WHERE slug = 'cougar'
   AND system = 'dead-reign'
   AND instr(skills_note, 'Dark Places p.41') = 0;

-- Read the result back. This script asserts its OWN row and nothing else.
SELECT 'the Cougar carries the Dark Places figures once' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'cougar'
   AND instr(skills_note, 'Climb 89%, Land Navigation 87%') = 1
   AND length(skills_note) - length(replace(skills_note, 'Dark Places p.41', '')) = length('Dark Places p.41');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~754-dead-reign-cougar-dark-places-note.sql');
