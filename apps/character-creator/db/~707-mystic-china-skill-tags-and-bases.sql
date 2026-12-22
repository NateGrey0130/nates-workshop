-- Mystic China: tag the held skills its skill list reuses with
-- ninjas-and-superspies, and give four of them this book's own percentages.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~707-mystic-china-skill-tags-and-bases.sql
--
-- Mystic China (1995, the Ninjas & Superspies sourcebook, slug mystic-china)
-- prints its skill list on p.9-13 (cache p010-p014, page_offset 1; folios
-- confirmed on a 110 dpi render). Of its 45 skills, ten are new rows in ~706
-- and 35 are held. Diffed against production on 2026-12-22
-- (catalog-diff.mjs --remote --table skills): 24 by their own name, 7 by an
-- alias (Tiao Qi/Chinese Checkers, Xiang Qi/Shogi, Lore: Chinese Classical
-- Studies, Lore: Chinese Mythology: Taoist and Buddhist, Lore: Feng
-- Shui/Geomancy, W.P. Mouth Weapons (Blow Guns)), and 7 under another name
-- (Artistic Calligraphy as Calligraphy, Wei Qi or Go as Go, Chemistry -
-- Chinese Alchemical as Chinese Alchemy, Chinese History as History,
-- Chinese, Language (Other Oriental) as Language: Other, W.P. Polearm as
-- W.P. Pole Arm, W.P. Crossbow as W.P. Cross Bow).
--
-- That day 31 of the 35 had a systems array without ninjas-and-superspies,
-- and 4 had systems NULL (Language: Other, W.P. Blunt, W.P. Chain, W.P.
-- Knife), which already reach every game and are left NULL. No skill in
-- production was tagged ninjas-and-superspies.
--
-- PART 1, the tag. Sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which
-- sets systems on a clean build, so a rebuild does not undo it. The tag is
-- appended to whatever array the row holds, so every other game's tag stays.
-- Guarded: only a non-NULL array lacking the tag is touched; a re-run is a
-- no-op.
--
-- PART 2, four bases. The book prints Begging 8% +1%, Fasting 54% +4%,
-- Archaeology 35% +5% (p.10) and Chinese Antiquarianism 35% +5% (p.10), each
-- read off the render. Nate, 2026-12-20: the book's figures become this
-- system's skill_system_bases rows (newest book wins, his 2026-10-04 rule),
-- the catalog's figures kept in each row's note; skills.base is not changed.
-- Production held no ninjas-and-superspies skill_system_bases row that day.
-- Where an earlier Revised Ninjas & Superspies row exists for one of these
-- names (sys-14 may write Begging 30 +2), this book's figure replaces it:
-- the INSERT adds a missing row and the UPDATE after it rewrites a held one.
-- Guarded: the UPDATE touches only a row whose figures differ, so a re-run
-- is a no-op.
--
-- Not stored here: History, Chinese prints 45% +5% (catalog 40/5) and
-- Language (Other Oriental) 55% +5% (catalog 50/5); the ruling names four
-- skills, and these two are left as facts for the survey.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'ninjas-and-superspies')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"ninjas-and-superspies"') = 0
   AND name IN (
   'Calligraphy', 'Calligraphic Forgery', 'Tiao Qi/Chinese Checkers', 'Go',
   'Xiang Qi/Shogi', 'Shell Game', 'Yarrow Stick Counting', 'Archaeology',
   'Chinese Alchemy', 'Chinese Antiquarianism', 'Lore: Chinese Classical Studies', 'History, Chinese',
   'Lore: Chinese Mythology: Taoist', 'Lore: Chinese Mythology: Buddhist', 'Language: Other', 'Language Dialects',
   'Begging', 'Fasting', 'Lore: Feng Shui/Geomancy', 'Meditation',
   'W.P. Paired Weapons', 'W.P. Axe', 'W.P. Blunt', 'W.P. Chain',
   'W.P. Forked', 'W.P. Knife', 'W.P. Pole Arm', 'W.P. Spear',
   'W.P. Staff', 'W.P. Whip', 'W.P. Mouth Weapons (Blow Guns)', 'W.P. Small Thrown Weapons',
   'W.P. Bow', 'W.P. Cross Bow', 'W.P. Slingshot');

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Begging' AS name, 8 AS base, 1 AS per_level, 'Mystic China figure; the catalog row holds 30% +3% (Rifts Ultimate Edition).' AS note, 'Mystic China p.12' AS source_book
    UNION ALL SELECT 'Fasting', 54, 4, 'Mystic China figure; the catalog row holds 40% +3% (Rifts Ultimate Edition).', 'Mystic China p.12'
    UNION ALL SELECT 'Archaeology', 35, 5, 'Mystic China figure; the catalog row holds 20% +5% (Rifts Ultimate Edition).', 'Mystic China p.10'
    UNION ALL SELECT 'Chinese Antiquarianism', 35, 5, 'Mystic China figure; the catalog row holds 30% +5% (Rifts World Book 25: China 2).', 'Mystic China p.10'
  ) v JOIN skills s ON s.name = v.name;

UPDATE skill_system_bases SET
       base = (CASE skill_name WHEN 'Begging' THEN 8 WHEN 'Fasting' THEN 54 WHEN 'Archaeology' THEN 35 ELSE 35 END),
       per_level = (CASE skill_name WHEN 'Begging' THEN 1 WHEN 'Fasting' THEN 4 ELSE 5 END),
       note = (CASE skill_name
         WHEN 'Begging' THEN 'Mystic China figure; the catalog row holds 30% +3% (Rifts Ultimate Edition).'
         WHEN 'Fasting' THEN 'Mystic China figure; the catalog row holds 40% +3% (Rifts Ultimate Edition).'
         WHEN 'Archaeology' THEN 'Mystic China figure; the catalog row holds 20% +5% (Rifts Ultimate Edition).'
         ELSE 'Mystic China figure; the catalog row holds 30% +5% (Rifts World Book 25: China 2).' END),
       source_book = (CASE skill_name WHEN 'Begging' THEN 'Mystic China p.12' WHEN 'Fasting' THEN 'Mystic China p.12' ELSE 'Mystic China p.10' END)
 WHERE system = 'ninjas-and-superspies'
   AND skill_name IN ('Begging', 'Fasting', 'Archaeology', 'Chinese Antiquarianism')
   AND NOT ((skill_name = 'Begging' AND base = 8 AND per_level = 1)
         OR (skill_name = 'Fasting' AND base = 54 AND per_level = 4)
         OR (skill_name = 'Archaeology' AND base = 35 AND per_level = 5)
         OR (skill_name = 'Chinese Antiquarianism' AND base = 35 AND per_level = 5));

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the 31 tagged rows carry ninjas-and-superspies' AS assertion, count(*) AS got, 31 AS want
  FROM skills WHERE systems IS NOT NULL AND instr(systems, '"ninjas-and-superspies"') > 0
   AND name IN (
   'Calligraphy', 'Calligraphic Forgery', 'Tiao Qi/Chinese Checkers', 'Go',
   'Xiang Qi/Shogi', 'Shell Game', 'Yarrow Stick Counting', 'Archaeology',
   'Chinese Alchemy', 'Chinese Antiquarianism', 'Lore: Chinese Classical Studies', 'History, Chinese',
   'Lore: Chinese Mythology: Taoist', 'Lore: Chinese Mythology: Buddhist', 'Language Dialects',
   'Begging', 'Fasting', 'Lore: Feng Shui/Geomancy', 'Meditation',
   'W.P. Paired Weapons', 'W.P. Axe', 'W.P. Forked', 'W.P. Pole Arm', 'W.P. Spear',
   'W.P. Staff', 'W.P. Whip', 'W.P. Mouth Weapons (Blow Guns)', 'W.P. Small Thrown Weapons',
   'W.P. Bow', 'W.P. Cross Bow', 'W.P. Slingshot');

SELECT 'the four Mystic China bases are in' AS assertion, count(*) AS got, 4 AS want
  FROM skill_system_bases WHERE system = 'ninjas-and-superspies'
   AND ((skill_name = 'Begging' AND base = 8 AND per_level = 1)
     OR (skill_name = 'Fasting' AND base = 54 AND per_level = 4)
     OR (skill_name = 'Archaeology' AND base = 35 AND per_level = 5)
     OR (skill_name = 'Chinese Antiquarianism' AND base = 35 AND per_level = 5));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~707-mystic-china-skill-tags-and-bases.sql');
