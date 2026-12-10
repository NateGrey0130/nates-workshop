-- Rifts Sourcebook Three: Mindwerks printed 54-56 prints a European Simvan
-- Monster Riders block. The held class simvan-monster-rider follows Rifts
-- World Book 30: D-Bees of North America (2007, the newest printing), which
-- states nearly every figure Mindwerks (1994) does, so production stands on
-- each of those (ruling of 2026-12-09: the newest printing that states a
-- figure wins). Mindwerks alone states the European languages, the female
-- Herbology skill, the M.O.M. implant habit and the furs and metals carried.
-- They are added here to GM Notes and extraction_notes as prose, not as
-- skills: they describe the European population, and the catalog holds no
-- Simvanese or Herbology row.
--
-- Sorts after ~098-d-bees-updates-ten-classes-five-books.sql, which rewrote
-- this class whole; a name sorting before it would be undone by a rebuild.
-- Guarded on its own marker, so a re-run is a no-op.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~496-mindwerks-simvan-european-notes.sql

UPDATE imported_classes
   SET markdown = replace(replace(markdown,
         'Factor and diet make them hard company.',
         'Factor and diet make them hard company.

Rifts Sourcebook Three: Mindwerks (printed 54-56) describes the European
Simvan, most of them pledged to the Brodkil Empire and the rest allied to the
Gargoyles or independent; a player character who sides with humankind may be
an outcast. Most European Simvan speak Simvanese (98%) and Brodkil, Gobblely
and Euro at +20%, and a female adds one more language of choice (+20%) and
Herbology (+20%, a Rifts England skill). Most avoid M.O.M. implants, though
some take them for greater psionic power, and they will accept a prosthetic
limb to replace a lost one. A typical European Simvan carries 1D6x100 credits
and 1D4x1,000 credits worth of furs and precious metals. European mounts
include the eurotorpid, stone-claw, mega-foot mastica, gryphon, peryton,
dragondactyl and melech.'),
         'Not evil: the alignment line is any."',
         'Not evil: the alignment line is any. || MINDWERKS: Rifts Sourcebook Three: Mindwerks printed 54-56 (cache p055-p057, page_offset 1), read off a 150 dpi render on 2026-12-10, prints a European Simvan Monster Riders block (1994). It agrees with this class on the attribute dice, Horror Factor 12, size and weight, Hit Points 1D4x10, S.D.C. 2D6x10, male P.P.E. 4D4, keen vision and nightvision 120 feet, and each sex''s I.S.P. and named powers; it prints no female P.P.E. Where it differs (the alignment wording, two attacks per melee plus hand to hand, each sex''s skills and bonuses, the six optional skills, no related or secondary skills, the knife and two energy weapons, 1D6x100 credits, and the Simvan and Seeker ladder on printed 108, which repeats the Lone Star column) the D-Bees printing is newer and states the figure, so the class stands. Mindwerks alone states the languages (Simvanese 98%; Brodkil, Gobblely and Euro +20%; females one more of choice +20%), the female Herbology (+20%), the M.O.M. implant habit and the furs and metals; it states them for the European population and the catalog has no Simvanese or Herbology row, so they are GM Notes prose, not skills (judgement)."'),
       updated_at = datetime('now')
 WHERE class_id = 'simvan-monster-rider'
   AND instr(markdown, 'MINDWERKS:') = 0
   AND instr(markdown, 'Factor and diet make them hard company.') > 0
   AND instr(markdown, 'Not evil: the alignment line is any."') > 0;

-- Read the result back. This script asserts its OWN edit and nothing else.
SELECT 'the Mindwerks note and GM Notes paragraph are in, with no CR' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'simvan-monster-rider'
   AND instr(markdown, 'MINDWERKS: Rifts Sourcebook Three') > 0
   AND instr(markdown, 'Most European Simvan speak Simvanese') > 0
   AND instr(markdown, char(13)) = 0;

INSERT INTO data_script_runs (filename) VALUES ('~496-mindwerks-simvan-european-notes.sql');
