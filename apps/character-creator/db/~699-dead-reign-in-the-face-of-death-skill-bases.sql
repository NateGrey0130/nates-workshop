-- In the Face of Death: this book's Dead Reign base for Military
-- Fortification, and the tag that lets a Dead Reign character pick it.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- and changes rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~699-dead-reign-in-the-face-of-death-skill-bases.sql
--
-- Dead Reign Sourcebook 7: In the Face of Death (2020) prints three held
-- skills with a base on p.107-109 (cache p108-p110, page_offset 1). Production
-- read on 2026-12-22 (q.mjs --remote, skill_system_bases):
--   Bicycling (Expanded), 50% +5% (p.107): production already holds a
--     dead-reign base of 60% +3% from Dead Reign p.194 (~691). The core's
--     base stands; this book's figure is a fact for the survey, not a row.
--   Military Fortification, Defenses and Traps, 30% +5% (p.107): held as
--     Military Fortification (Military, 30% +5%, Rifts Ultimate Edition
--     p.302-303), with no dead-reign base and systems ["rifts"] only, so no
--     Dead Reign character could pick it. Written below: the base, and the
--     tag.
--   Metalworking, 40% +5% (p.109): not the same skill as Metalwork and Forge,
--     so it is a new row in ~698 with its own base, and needs no row here.
--
-- The catalog base row is left alone: production wins on its own rows, and
-- this game's figure is read through skill_system_bases (migration 061, F83).
-- The tag is appended to the row's systems array, as ~693 does, so the Rifts
-- tag stays; this file sorts after zzzzzzzzzzzzzzzz-tag-skill-systems.sql,
-- so a rebuild does not undo it.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, only where the
-- skill row exists; the tag only where the array lacks "dead-reign". A re-run
-- is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Military Fortification' AS name, 30 AS base, 5 AS per_level,
           'Printed as Military Fortification, Defenses and Traps.' AS note,
           'In the Face of Death p.107' AS source_book
  ) v JOIN skills s ON s.name = v.name;

UPDATE skills SET systems = json_insert(systems, '$[#]', 'dead-reign')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"dead-reign"') = 0
   AND name = 'Military Fortification';

-- Read the result back.
SELECT 'Military Fortification carries a Dead Reign base of 30/5' AS assertion,
       count(*) AS got, 1 AS want
  FROM skill_system_bases
 WHERE system = 'dead-reign' AND skill_name = 'Military Fortification'
   AND base = 30 AND per_level = 5;
SELECT 'Military Fortification is tagged dead-reign' AS assertion,
       count(*) AS got, 1 AS want
  FROM skills
 WHERE name = 'Military Fortification' AND instr(systems, '"dead-reign"') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~699-dead-reign-in-the-face-of-death-skill-bases.sql');
