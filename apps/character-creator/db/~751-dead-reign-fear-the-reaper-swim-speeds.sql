-- Dead Reign Sourcebook 4: Fear the Reaper (printed 44; cache p045, page_offset 1, read off a render) -
-- the swim speed it gives an existing zombie, as a sentence on that row's skills_note. No stat changes.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~751-dead-reign-fear-the-reaper-swim-speeds.sql
--
-- Sorts after ~694-dead-reign-dark-places-zombies-b.sql, which inserts the Impersonator Zombie.
--
-- Page 44 gives a swim speed to five types: Fast Attack 2D4+4; Mock, Impersonator and Thinker 1D4+2;
-- Pattern 1D4+1. ONLY THE IMPERSONATOR WAS A ROW in production on 2026-12-22. The Fast Attack, Mock,
-- Thinker and Pattern Zombies are core-book creatures not yet imported, so nothing is written for them
-- here: an UPDATE would match nothing and be recorded as run. Their notes belong to a script that sorts
-- after the one that inserts them.
--
-- Page 44 says the other types cannot swim unless noted otherwise. The held Bug Boy, Fused Zombie,
-- Fast-Slow Zombie, Juggernaut, Multi-Zombie, Parasite Juggernaut, Pretty Zombie, Trash Crawler and Worm
-- Meat rows already say so, and the Sewer Crawler is noted otherwise by its own book: none is touched.
--
-- The Impersonator's own block (Dark Places) lists it as unable to swim; the note names both readings.

UPDATE creatures
   SET skills_note = skills_note || ' Swimming Spd 1D4+2, only if it knew how to swim in life; it can work out how to stay afloat on a flotation device, driftwood or a boat, and can handle a boat if it could in life (Fear the Reaper p.44; its own Dark Places block says it cannot swim).'
 WHERE slug = 'impersonator-zombie'
   AND instr(skills_note, 'Fear the Reaper p.44') = 0;

-- Read the result back. This script asserts its OWN row and nothing else.
SELECT 'the Impersonator Zombie carries its swim speed once' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'impersonator-zombie'
   AND instr(skills_note, 'Climb 45%/30%') = 1
   AND instr(skills_note, 'Swimming Spd 1D4+2') > 0
   AND length(skills_note) - length(replace(skills_note, 'Fear the Reaper p.44', '')) = length('Fear the Reaper p.44');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~751-dead-reign-fear-the-reaper-swim-speeds.sql');
