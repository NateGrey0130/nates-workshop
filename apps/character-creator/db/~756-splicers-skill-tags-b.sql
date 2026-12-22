-- Splicers: tag the held skills described on printed 195-202 with this game's
-- system, and carry this game's figure where it differs from the held row.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~756-splicers-skill-tags-b.sql
--
-- Splicers (2004) lists its skills on p.187-188 (cache p188-p189, page_offset
-- 1). This batch is every skill whose description starts on p.195-202: Trap &
-- Mine Detection, then Physical, Rogue, Science, Technical, Transportation and
-- Wilderness as far as Preserve Food. Skin & Prepare Animal Hides, Spelunking
-- and Track & Trap Animals start on p.203 and are a later batch, as are the
-- W.P.s. Every percentage was read twice, in the description and on a render of
-- the p.188 list, and the two agree.
--
-- Diffed against production on 2026-12-22 (catalog-diff.mjs --remote --table
-- skills --compare base,per_level): 73 names, 10 true gaps added by
-- ~755-splicers-new-skills-b.sql, 62 held rows, and Horsemanship: Racing, which
-- is no skill of its own here (below). Seven of the 62 are held under another
-- name: Trap & Mine Detection as Trap/Mine Detection, Card Shark as Cardsharp,
-- Gambling as Gambling (Standard), Breaking Horses as Breaking/Taming Wild
-- Horse, Horsemanship as Horsemanship: General, Kayaking & Canoes as Boat:
-- Paddle Types/Canoe/Kayak, Herding as Herding Cattle; Identify Plants &
-- Fruits is Identify Plants & Fruit. Genetics was a gap in the survey; Dead
-- Reign has added it since at this book's own 30% +3%, so it is tagged (this
-- book asks only for Biology first).
--
-- That day 40 of the 62 had a systems array without splicers and 22 had systems
-- NULL (they already reach every game and are left NULL).
--
-- Horsemanship: Racing (special) is a line of the p.188 list, but p.200 prints
-- it as a paragraph of Horsemanship, rolled on that skill's second number. It
-- is a note on the splicers figure of Horsemanship: General, not a row.
--
-- A SEPARATE FILE sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which
-- sets systems on a clean build, so this tag is not undone by a rebuild. The
-- tag is appended to whatever array the row holds, so every other game's tag
-- stays. No base, category or figure of a held row is changed: production
-- wins for every other game, and this game's own figures go in
-- skill_system_bases (migration 061, F83).
--
-- Acrobatics and Gymnastics get no figure: the p.188 list prints "various", and
-- p.195-196 give a percentage per stunt, not one for the skill. The book's
-- Gymnastics adds 2D6 S.D.C. where the held note says 1D6. Hunting prints no
-- percentage. The five Hand to Hand styles are the held rows, same tables.
--
-- Guarded: only a non-NULL array lacking "splicers" is touched, and the
-- skill_system_bases rows are INSERT OR IGNORE on (skill_name, system), each
-- only where the skill row exists. A re-run is a no-op. The figures go in as
-- three statements because D1 caps a compound SELECT at five terms.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'splicers')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"splicers"') = 0
   AND name IN (
   'Trap/Mine Detection',
   'Hand to Hand: Basic', 'Hand to Hand: Expert', 'Hand to Hand: Martial Arts', 'Hand to Hand: Assassin', 'Hand to Hand: Commando',
   'Acrobatics', 'Aerobic Athletics', 'Athletics (general)', 'Body Building & Weight Lifting', 'Boxing',
   'Climbing', 'Fencing', 'Forced March', 'Gymnastics', 'Juggling', 'Kick Boxing', 'Outdoorsmanship',
   'Physical Labor', 'Prowl', 'Running', 'Swimming', 'Wrestling',
   'Cardsharp', 'Concealment', 'Find Contraband', 'Gambling (Standard)', 'Imitate Voices & Sounds',
   'Palming', 'Seduction', 'Streetwise', 'Ventriloquism',
   'Astronomy & Navigation', 'Biology', 'Botany', 'Chemistry', 'Genetics',
   'Mathematics: Basic', 'Mathematics: Advanced', 'Xenology', 'Zoology',
   'Art', 'Breed Dogs', 'Excavation', 'History', 'Leather Working', 'Masonry', 'Research', 'Rope Works',
   'Breaking/Taming Wild Horse', 'Horsemanship: General', 'Boat: Paddle Types/Canoe/Kayak', 'Trick Riding',
   'Carpentry', 'Boat Building', 'Dowsing', 'Fasting', 'Herding Cattle', 'Hunting',
   'Identify Plants & Fruit', 'Land Navigation', 'Preserve Food'
   );

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'splicers', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Trap/Mine Detection' AS name, 25 AS base, 5 AS per_level, 'By eye alone; with detection equipment +50% to locate mines and explosives, +10% for other traps.' AS note, 'Splicers p.195' AS source_book
    UNION ALL SELECT 'Astronomy & Navigation', 20, 5, '+10% with Mathematics: Advanced.', 'Splicers p.198'
    UNION ALL SELECT 'Chemistry', 35, 5, NULL, 'Splicers p.198'
    UNION ALL SELECT 'Mathematics: Basic', 78, 2, NULL, 'Splicers p.198'
    UNION ALL SELECT 'Mathematics: Advanced', 68, 2, NULL, 'Splicers p.198'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'splicers', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Xenology' AS name, 15 AS base, 5 AS per_level, NULL AS note, 'Splicers p.198' AS source_book
    UNION ALL SELECT 'Excavation', 25, 5, '+5% to Dowsing for an underground river or spring, +5% to Spelunking.', 'Splicers p.199'
    UNION ALL SELECT 'History', 40, 5, 'The rise of the Machine (N.E.X.U.S.), the Human Resistance and the Great Houses, with a sketchy view of what came before.', 'Splicers p.199'
    UNION ALL SELECT 'Leather Working', 45, 5, NULL, 'Splicers p.199'
    UNION ALL SELECT 'Masonry', 30, 5, NULL, 'Splicers p.199'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'splicers', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Research' AS name, 50 AS base, 5 AS per_level, NULL AS note, 'Splicers p.199-200' AS source_book
    UNION ALL SELECT 'Horsemanship: General', 40, 4, 'Splicers prints 40%/20% +4%, the catalog figure, and covers War Mounts and other unusual mounts. Horsemanship: Racing is part of this skill, rolled on the second number: a failure runs 10% short of top speed; a burst 25% over top speed lasts one minute, once every four minutes and at most three times in 15. Charging on horseback: +1 parry and dodge, +1D6 damage.', 'Splicers p.200'
    UNION ALL SELECT 'Boat: Paddle Types/Canoe/Kayak', 50, 4, NULL, 'Splicers p.201'
    UNION ALL SELECT 'Trick Riding', 60, 3, 'Requires Horsemanship. No penalty for tricks and stunts, and aimed or called shots from horseback without penalty.', 'Splicers p.201'
    UNION ALL SELECT 'Preserve Food', 30, 5, NULL, 'Splicers p.202-203'
  ) v JOIN skills s ON s.name = v.name;

-- Read the result back.
SELECT 'every held skill of this batch carries splicers or reaches every game' AS assertion,
       count(*) AS got, 62 AS want
  FROM skills
 WHERE name IN (
   'Trap/Mine Detection',
   'Hand to Hand: Basic', 'Hand to Hand: Expert', 'Hand to Hand: Martial Arts', 'Hand to Hand: Assassin', 'Hand to Hand: Commando',
   'Acrobatics', 'Aerobic Athletics', 'Athletics (general)', 'Body Building & Weight Lifting', 'Boxing',
   'Climbing', 'Fencing', 'Forced March', 'Gymnastics', 'Juggling', 'Kick Boxing', 'Outdoorsmanship',
   'Physical Labor', 'Prowl', 'Running', 'Swimming', 'Wrestling',
   'Cardsharp', 'Concealment', 'Find Contraband', 'Gambling (Standard)', 'Imitate Voices & Sounds',
   'Palming', 'Seduction', 'Streetwise', 'Ventriloquism',
   'Astronomy & Navigation', 'Biology', 'Botany', 'Chemistry', 'Genetics',
   'Mathematics: Basic', 'Mathematics: Advanced', 'Xenology', 'Zoology',
   'Art', 'Breed Dogs', 'Excavation', 'History', 'Leather Working', 'Masonry', 'Research', 'Rope Works',
   'Breaking/Taming Wild Horse', 'Horsemanship: General', 'Boat: Paddle Types/Canoe/Kayak', 'Trick Riding',
   'Carpentry', 'Boat Building', 'Dowsing', 'Fasting', 'Herding Cattle', 'Hunting',
   'Identify Plants & Fruit', 'Land Navigation', 'Preserve Food'
   )
   AND (systems IS NULL OR instr(systems, '"splicers"') > 0);

SELECT 'fifteen splicers skill_system_bases rows' AS assertion, count(*) AS got, 15 AS want
  FROM skill_system_bases
 WHERE system = 'splicers' AND skill_name IN (
   'Trap/Mine Detection', 'Astronomy & Navigation', 'Chemistry', 'Mathematics: Basic', 'Mathematics: Advanced',
   'Xenology', 'Excavation', 'History', 'Leather Working', 'Masonry',
   'Research', 'Horsemanship: General', 'Boat: Paddle Types/Canoe/Kayak', 'Trick Riding', 'Preserve Food');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~756-splicers-skill-tags-b.sql');
