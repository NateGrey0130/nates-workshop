-- Mystic China: what its reprints of eight Revised Ninjas & Superspies martial
-- art forms print differently, Bok Pai to Lee Kwan Choo (p.174-188)
-- 8 martial_art_forms rows, variant_note only.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~812-fix-mystic-china-form-reprints-a.sql
--
-- Mystic China (1995, slug mystic-china). Cache page = printed page + 1;
-- printed 174-175, 177-182 and 186-188 were read whole on 140 dpi renders and
-- compared line by line with the production rows and with the Revised N&S text
-- (printed 85-95) on 2026-12-24.
--
-- Ruling (Nate, 2026-12-20, survey Q4): a reprinted form stays the N&S row and
-- keeps its figures; this book's revisions are notes on it. So no figure,
-- power category, pick or source_book is changed here.
--
-- * The survey calls Bok Pai's +4 Spd and +10 S.D.C. additions of this book.
--   They are not: Revised N&S p.85 prints both, at the foot of the column, and
--   the held row has them. They are not in the note.
-- * No reprint gives the years of study, the trade of a power for a skill
--   program, or the forms it shortens. That is true of all eight, so it is said
--   here and not on each row.
-- * A changed word that changes no rule is not noted.
--
-- Guarded: a row whose note already cites Mystic China is left alone, so a
-- re-run appends nothing. An existing note is kept in front of the new text.

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.174-175: Specialty Katas include Chi Katas at every pick (levels 1, 4, 9 and 12); the level 4 and 9 picks no longer offer Atemi Abilities; level 10 gives +1 to parry and dodge, not +2; level 14 gives +1 to Crane Fist damage, not +2.'
  WHERE name = 'Bok Pai' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.177-178: the level 7, 10 and 14 picks are Atemi (Advanced Atemi included) or Body Hardening, with Demon Hunter exercises allowed at 10 and 14 but not named at 7; none of the three offers Chi Mastery. The weapon katas are named W.P. White Jade Fan and W.P. White Jade Fan - Paired, not W.P. Blunt and W.P. Paired Weapons.'
  WHERE name = 'Chi Hsuan Men' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.178-179: Atemi includes Advanced Atemi at every pick (levels 1, 4, 8 and 12); the level 8 pick, a bare Martial Art Skill in Ninjas & Superspies, is named as Arts of Invisibility, Atemi or Body Hardening. The 2D4 bonus is printed as going to P.P. and no S.D.C. bonus is printed, probably a misprint of the 2D4 S.D.C.'
  WHERE name = 'Ch''in-Na' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.179-180: the picks at levels 3, 7, 11 and 14 allow Chi Katas among the Specialty Katas, and those at 7, 11 and 14 allow Demon Hunter exercises among the Body Hardening (the level 1 picks name neither). The overhead fore-knuckle fist and the roundhouse strike do 1D10 or 2D4+2 damage. The weapon katas are named W.P. Pa-Kua Lance, W.P. Willow Leaf Double Swords (Paired) and W.P. "Eighteen" Staff, without W.P. Spear or W.P. Short Sword.'
  WHERE name = 'Choy-Li-Fut' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.180-181, which also calls it Pu Kung Fu: knockout/stun on a natural 19 or 20 comes at level 1 (and is printed again at level 3); level 15 gives +2, not +1, to somersault, stagger, roll and back flip. The language is usually Cantonese.'
  WHERE name = 'Drunken Style Kung Fu' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.181-182: Body Hardening includes Demon Hunter exercises at every pick (levels 1, 4, 7 and 10); Specialty Katas include Chi Katas at levels 4, 7 and 10 but not at level 1. The entrance line reads no alignment restrictions, with the same three attribute minimums. Its students are rivals of the Black Tiger (Shan Tung) school.'
  WHERE name = 'Fu-Chiao Pai' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.186-187: the picks at levels 3, 6, 9 and 13 allow Demon Hunter exercises among the Body Hardening (the level 1 picks do not name them); the level 13 pick, a bare Martial Art Skill in Ninjas & Superspies, is named as Arts of Invisibility, Body Hardening or Martial Art Techniques; level 13 prints no knockout/stun on a natural 18, 19 or 20. The language is the Cantonese dialect.'
  WHERE name = 'Kuo-Ch''uan' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.187-188: level 11 adds one more Martial Art Skill (no category named) to its +1 to leap; the skills add Wilderness Survival (printed as "Wilderness, Survival"); and the form must be used alone, since performing another form breaks the concentration it needs.'
  WHERE name = 'Lee Kwan Choo' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 8 rows carry the note, once' AS assertion, count(*) AS got, 8 AS want
  FROM martial_art_forms WHERE system = 'ninjas-and-superspies'
   AND name IN ('Bok Pai', 'Chi Hsuan Men', 'Ch''in-Na', 'Choy-Li-Fut', 'Drunken Style Kung Fu', 'Fu-Chiao Pai', 'Kuo-Ch''uan', 'Lee Kwan Choo')
   AND length(variant_note) - length(replace(variant_note, 'Mystic China p.', '')) = length('Mystic China p.');
SELECT 'and the two older notes are still in front' AS assertion, count(*) AS got, 2 AS want
  FROM martial_art_forms WHERE system = 'ninjas-and-superspies'
   AND ((name = 'Drunken Style Kung Fu' AND substr(variant_note, 1, 16) = 'The p.81 roster ')
     OR (name = 'Fu-Chiao Pai' AND substr(variant_note, 1, 15) = 'The entry says '));
SELECT 'and all 8 still cite Ninjas & Superspies' AS assertion, count(*) AS got, 8 AS want
  FROM martial_art_forms WHERE system = 'ninjas-and-superspies'
   AND name IN ('Bok Pai', 'Chi Hsuan Men', 'Ch''in-Na', 'Choy-Li-Fut', 'Drunken Style Kung Fu', 'Fu-Chiao Pai', 'Kuo-Ch''uan', 'Lee Kwan Choo')
   AND source_book LIKE 'Ninjas & Superspies p.%';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~812-fix-mystic-china-form-reprints-a.sql');
