-- Mystic China: what its reprints of seven Revised Ninjas & Superspies martial
-- art forms print differently, Mien-Ch'uan to Tien-Hsueh (p.190-200)
-- 7 martial_art_forms rows, variant_note only.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~823-fix-mystic-china-form-reprints-b.sql
--
-- Mystic China (1995, slug mystic-china). Cache page = printed page + 1;
-- printed 190-192 and 196-200 were read whole on 140 dpi renders and compared
-- line by line with the production rows and with the Revised N&S text (printed
-- 96-98, 100-105, 108-109) on 2026-12-24. The first eight reprints are ~812.
--
-- Ruling (Nate, 2026-12-20, survey Q4): a reprinted form stays the N&S row and
-- keeps its figures; this book's revisions are notes on it. So no figure,
-- power category, pick or source_book is changed here.
--
-- * Snake Style's bonuses are printed "Add 44 to M.E." and "Add 44 to M.A."
--   (p.198), in the page image too. That is +4, which N&S prints: no
--   difference, and not in the note.
-- * No reprint gives the years of study, the trade of a power for a skill
--   program, or the forms it shortens. That is true of all seven, so it is said
--   here and not on each row.
-- * A changed word that changes no rule is not noted.
--
-- Guarded: a row whose note already cites Mystic China is left alone, so a
-- re-run appends nothing. An existing note is kept in front of the new text.

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.190-191: adds a special attack, Sticky Hands (a strike to touch the victim''s hands; on a success the victim can defend only with a snap kick, which cannot do critical, knockout or death blow damage, while the attacker makes a normal number of backhand and palm strikes; the way out is an escape move such as a roll or back flip that beats the attacker''s roll), used against hand-oriented artists. Special Katas include Chi Katas at every pick (levels 1, 3, 7 and 12); the level 7 pick no longer offers Body Hardening.'
  WHERE name = 'Mien-Ch''uan' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.191-192: the level 4 and 8 picks offer the Monkey Katas but no other Special Katas; the level 15 pick includes Demon Hunter exercises among the Body Hardening (the other picks do not name them). A further Monkey Kata is taken in place of a Martial Art Ability, where Ninjas & Superspies says in place of the usual Special Katas.'
  WHERE name = 'Monkey Style Kung Fu' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.196-197: level 1 prints no death blow on a natural 20, though death blow is still among the special attacks; Special Katas include Chi Katas at levels 4, 8 and 12 (the level 1 picks do not name them).'
  WHERE name = 'Pao Pat Mei' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.197: Specialty Katas include Chi Katas at every pick (levels 1, 4, 8, 11 and 15), and Body Hardening includes Demon Hunter exercises at levels 4, 8, 11 and 15 (the level 1 picks do not name them).'
  WHERE name = 'Shao-Lin Kung Fu' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.198, which also calls it She Shen Kung Fu: level 2 prints no +1 to damage; level 12 gives +2 to parry and dodge, not +1; Chi Mastery includes the advanced abilities at levels 3, 7 and 13 (the level 1 pick does not name them).'
  WHERE name = 'Snake Style Kung Fu' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.198-199: +2 to P.P., not +1; level 1 selects three powers from Chi Mastery and Specialty Katas, not two, beside the one Zenjoriki Power; level 7 gives +2 to strike, not +1; the katas include Chi Katas at every such pick (levels 1, 5, 10 and 14). The knockdown that does 1D6 damage and knocks the victim back is printed after Palm Strike, not after Push Open Hand. Level 12 is printed as +1 to parry/dodge.'
  WHERE name = 'Tai-Chi Ch''uan' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

UPDATE martial_art_forms SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Reprinted with changes in Mystic China p.199-200: Dim Mak requires taking the Dim Mak Atemi Ability, and level 2 no longer grants it; the level 1 Zenjoriki Power may instead be the Long-Distance Dim Mak, an Advanced Atemi; those at levels 5, 10 and 13 may each instead be two Atemi (advanced included); Chi Mastery includes the advanced abilities at levels 3 and 12, and Atemi the advanced ones at 12. Level 1 gives critical strike or knockout from behind, not critical strike alone; level 9 gives Dim Mak, not a critical strike, on a natural 18 or better.'
  WHERE name = 'Tien-Hsueh' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 7 rows carry the note, once' AS assertion, count(*) AS got, 7 AS want
  FROM martial_art_forms WHERE system = 'ninjas-and-superspies'
   AND name IN ('Mien-Ch''uan', 'Monkey Style Kung Fu', 'Pao Pat Mei', 'Shao-Lin Kung Fu', 'Snake Style Kung Fu', 'Tai-Chi Ch''uan', 'Tien-Hsueh')
   AND length(variant_note) - length(replace(variant_note, 'Mystic China p.', '')) = length('Mystic China p.');
SELECT 'and the two older notes are still in front' AS assertion, count(*) AS got, 2 AS want
  FROM martial_art_forms WHERE system = 'ninjas-and-superspies'
   AND ((name = 'Snake Style Kung Fu' AND substr(variant_note, 1, 18) = 'The entrance line ')
     OR (name = 'Tai-Chi Ch''uan' AND substr(variant_note, 1, 18) = 'The level 12 line '));
SELECT 'and all 7 still cite Ninjas & Superspies' AS assertion, count(*) AS got, 7 AS want
  FROM martial_art_forms WHERE system = 'ninjas-and-superspies'
   AND name IN ('Mien-Ch''uan', 'Monkey Style Kung Fu', 'Pao Pat Mei', 'Shao-Lin Kung Fu', 'Snake Style Kung Fu', 'Tai-Chi Ch''uan', 'Tien-Hsueh')
   AND source_book LIKE 'Ninjas & Superspies p.%';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~823-fix-mystic-china-form-reprints-b.sql');
