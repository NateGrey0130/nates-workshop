-- The printed experience ladders for the five Endless Dead O.C.C.s, from Dead
-- Reign Sourcebook 7: In the Face of Death, printed 141-142. Endless Dead prints
-- none, so the import took the nearest core table for each and said so in its
-- extraction note. Ruling of 2026-12-20: the printed ladder wins and the
-- nearest-table note goes. Each ladder was read off a render of its page.
--
-- Three of the five core ladders are the printed ones figure for figure
-- (Wheelman, Zombie Hunter, Zombie Researcher), so those three change their note
-- only; the Sentinel and the Survivalist change both.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-endless-dead-xp-ladders.sql
--
-- Guarded on the text each UPDATE replaces, so a second run is a no-op. The
-- jobs and professions carry no ladder of their own and are not touched.

-- dead-reign-sentinel: ladder and note (In the Face of Death p.142).
UPDATE imported_classes SET markdown = replace(replace(markdown,
    'xp_table: [0, 2101, 4201, 8401, 16801, 24001, 34201, 49401, 68801, 93201, 128401, 168801, 218201, 278401, 328801]',
    'xp_table: [0, 1926, 3851, 7451, 15001, 21501, 31501, 41501, 54001, 75001, 105001, 140001, 190001, 240001, 300001]'),
    'EXPERIENCE: no table is printed for this class; it takes the Soldier ladder of the core book (Dead Reign printed 159), the nearest core class per the rulings of 2026-12-20: its skills are close to the Soldier with the Reconnaissance/Scout M.O.S. (Dead Reign printed 84).',
    'EXPERIENCE: Endless Dead prints no table for this class; it takes the Urban Explorer & Sentinel ladder, In the Face of Death p.142.')
  WHERE class_id = 'dead-reign-sentinel'
    AND instr(markdown, 'EXPERIENCE: no table is printed for this class; it takes the Soldier ladder of the core book (Dead Reign printed 159), the nearest core class per the rulings of 2026-12-20: its skills are close to the Soldier with the Reconnaissance/Scout M.O.S. (Dead Reign printed 84).') > 0
    AND instr(markdown, 'xp_table: [0, 2101, 4201, 8401, 16801, 24001, 34201, 49401, 68801, 93201, 128401, 168801, 218201, 278401, 328801]') > 0;

-- dead-reign-survivalist: ladder and note (In the Face of Death p.141).
UPDATE imported_classes SET markdown = replace(replace(markdown,
    'xp_table: [0, 2051, 4101, 8201, 16401, 25601, 35701, 50801, 69901, 95001, 130101, 180201, 230301, 282401, 354501]',
    'xp_table: [0, 2001, 4001, 8201, 16401, 24501, 34601, 49701, 69801, 94901, 129001, 179101, 229201, 279301, 329401]'),
    'EXPERIENCE: no table is printed for this class; it takes the Reaper ladder of the core book (Dead Reign printed 159), the nearest core class per the rulings of 2026-12-20: the two share Detect Ambush, Intelligence, Radio: Basic, Wilderness Survival, their W.P.s, Hand to Hand: Expert and six Electives (Dead Reign printed 78).',
    'EXPERIENCE: Endless Dead prints no table for this class; it takes the Survivalist, Wheelman, Skinner & Zombie Nerd ladder, In the Face of Death p.141.')
  WHERE class_id = 'dead-reign-survivalist'
    AND instr(markdown, 'EXPERIENCE: no table is printed for this class; it takes the Reaper ladder of the core book (Dead Reign printed 159), the nearest core class per the rulings of 2026-12-20: the two share Detect Ambush, Intelligence, Radio: Basic, Wilderness Survival, their W.P.s, Hand to Hand: Expert and six Electives (Dead Reign printed 78).') > 0
    AND instr(markdown, 'xp_table: [0, 2051, 4101, 8201, 16401, 25601, 35701, 50801, 69901, 95001, 130101, 180201, 230301, 282401, 354501]') > 0;

-- dead-reign-wheelman: the stored ladder already equals the printed one; the note only (In the Face of Death p.141).
UPDATE imported_classes SET markdown = replace(markdown,
    'EXPERIENCE: no table is printed for this class; it takes the Hound Master ladder of the core book (Dead Reign printed 158), per the rulings of 2026-12-20 and 2026-12-22.',
    'EXPERIENCE: Endless Dead prints no table for this class; it takes the Survivalist, Wheelman, Skinner & Zombie Nerd ladder, In the Face of Death p.141.')
  WHERE class_id = 'dead-reign-wheelman'
    AND instr(markdown, 'EXPERIENCE: no table is printed for this class; it takes the Hound Master ladder of the core book (Dead Reign printed 158), per the rulings of 2026-12-20 and 2026-12-22.') > 0;

-- dead-reign-zombie-hunter: the stored ladder already equals the printed one; the note only (In the Face of Death p.142).
UPDATE imported_classes SET markdown = replace(markdown,
    'EXPERIENCE: no table is printed for this class; it takes the Reaper ladder of the core book (Dead Reign printed 159), the nearest core class per the rulings of 2026-12-20: both are zombie fighters by trade, with Lore: Zombies, W.P. Handguns, an ancient W.P., Hand to Hand: Expert, six Electives and the same Secondary skill levels (Dead Reign printed 78).',
    'EXPERIENCE: Endless Dead prints no table for this class; it takes the Zombie Hunter & Raider ladder, In the Face of Death p.142.')
  WHERE class_id = 'dead-reign-zombie-hunter'
    AND instr(markdown, 'EXPERIENCE: no table is printed for this class; it takes the Reaper ladder of the core book (Dead Reign printed 159), the nearest core class per the rulings of 2026-12-20: both are zombie fighters by trade, with Lore: Zombies, W.P. Handguns, an ancient W.P., Hand to Hand: Expert, six Electives and the same Secondary skill levels (Dead Reign printed 78).') > 0;

-- dead-reign-zombie-researcher: the stored ladder already equals the printed one; the note only (In the Face of Death p.142).
UPDATE imported_classes SET markdown = replace(markdown,
    'EXPERIENCE: no table is printed for this class; it takes the Shepherd of the Damned ladder of the core book (Dead Reign printed 159), per the rulings of 2026-12-20 and 2026-12-22.',
    'EXPERIENCE: Endless Dead prints no table for this class; it takes the Zombie Researcher Scientist ladder, In the Face of Death p.142. That ladder repeats the Masked Lunatic ladder (In the Face of Death p.141) at every level; stored as printed.')
  WHERE class_id = 'dead-reign-zombie-researcher'
    AND instr(markdown, 'EXPERIENCE: no table is printed for this class; it takes the Shepherd of the Damned ladder of the core book (Dead Reign printed 159), per the rulings of 2026-12-20 and 2026-12-22.') > 0;

-- Read-backs. Five rows, each with ladder_ok = 1 and note_ok = 1.
SELECT class_id,
  CASE class_id
    WHEN 'dead-reign-sentinel' THEN instr(markdown, 'xp_table: [0, 1926, 3851, 7451, 15001, 21501, 31501, 41501, 54001, 75001, 105001, 140001, 190001, 240001, 300001]') > 0
    WHEN 'dead-reign-survivalist' THEN instr(markdown, 'xp_table: [0, 2001, 4001, 8201, 16401, 24501, 34601, 49701, 69801, 94901, 129001, 179101, 229201, 279301, 329401]') > 0
    WHEN 'dead-reign-wheelman' THEN instr(markdown, 'xp_table: [0, 2001, 4001, 8201, 16401, 24501, 34601, 49701, 69801, 94901, 129001, 179101, 229201, 279301, 329401]') > 0
    WHEN 'dead-reign-zombie-hunter' THEN instr(markdown, 'xp_table: [0, 2051, 4101, 8201, 16401, 25601, 35701, 50801, 69901, 95001, 130101, 180201, 230301, 282401, 354501]') > 0
    WHEN 'dead-reign-zombie-researcher' THEN instr(markdown, 'xp_table: [0, 2121, 4241, 8481, 17201, 25401, 35801, 51001, 71201, 96401, 131601, 181801, 232001, 282201, 342401]') > 0
  END AS ladder_ok,
  CASE class_id
    WHEN 'dead-reign-sentinel' THEN instr(markdown, 'it takes the Urban Explorer & Sentinel ladder, In the Face of Death p.142.') > 0
    WHEN 'dead-reign-survivalist' THEN instr(markdown, 'it takes the Survivalist, Wheelman, Skinner & Zombie Nerd ladder, In the Face of Death p.141.') > 0
    WHEN 'dead-reign-wheelman' THEN instr(markdown, 'it takes the Survivalist, Wheelman, Skinner & Zombie Nerd ladder, In the Face of Death p.141.') > 0
    WHEN 'dead-reign-zombie-hunter' THEN instr(markdown, 'it takes the Zombie Hunter & Raider ladder, In the Face of Death p.142.') > 0
    WHEN 'dead-reign-zombie-researcher' THEN instr(markdown, 'it takes the Zombie Researcher Scientist ladder, In the Face of Death p.142.') > 0
  END AS note_ok
FROM imported_classes
WHERE class_id IN ('dead-reign-sentinel', 'dead-reign-survivalist', 'dead-reign-wheelman', 'dead-reign-zombie-hunter', 'dead-reign-zombie-researcher')
ORDER BY class_id;

-- 0: no core-ladder note is left on the five.
SELECT count(*) AS should_be_zero FROM imported_classes
WHERE class_id IN ('dead-reign-sentinel', 'dead-reign-survivalist', 'dead-reign-wheelman', 'dead-reign-zombie-hunter', 'dead-reign-zombie-researcher')
  AND instr(markdown, 'EXPERIENCE: no table is printed for this class') > 0;

INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-endless-dead-xp-ladders.sql');
