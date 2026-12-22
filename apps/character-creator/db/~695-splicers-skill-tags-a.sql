-- Splicers: tag the held skills described on printed 189-194 with this game's
-- system, and carry this game's figure where it differs from the held row.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~695-splicers-skill-tags-a.sql
--
-- Splicers (2004) lists its skills on p.187-188 (cache p188-p189, page_offset
-- 1) and describes them from p.189. This batch is every skill whose
-- description starts on p.189-194: Communication, Domestic, Espionage, Medical
-- and Military up to Trap Construction (Trap & Mine Detection starts on p.195
-- with Physical, and is a later batch). Folio 193 confirmed on a render (cache
-- p194). That is 60 names (Sing is listed under two categories, described
-- once).
--
-- Diffed against production on 2026-12-22 (catalog-diff.mjs --remote --table
-- skills --compare base,per_level). Five are true gaps, added by
-- ~694-splicers-new-skills-a.sql. The other 55 are held, four of them under
-- another name: Bartering as Barter, Brewing: Basic as Brewing, Tracking as
-- Tracking (people), Demolitions Underwater as Demolitions: Underwater. Speak
-- Native Language and Read & Write Native Language reuse Language: Native
-- Tongue and Literacy: Native Language with the catalog's figures and no
-- skill_system_bases row (Nate, 2026-12-20); the book's 88%/1% and 80%/2% are
-- kept in the survey. That day 31 of the 55 had a systems array without
-- splicers and 24 had systems NULL (they already reach every game and are
-- left NULL).
--
-- A SEPARATE FILE sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which
-- sets systems on a clean build, so this tag is not undone by a rebuild. The
-- tag is appended to whatever array the row holds, so every other game's tag
-- stays. No base, category or figure of a held row is changed: production
-- wins for every other game, and this game's own figures go in
-- skill_system_bases (migration 061, F83).
--
-- Three held rows print a different figure here: Literacy: Other (catalog 30,
-- book 40), Gardening (catalog 36, book 34) and Holistic Medicine (catalog 20,
-- book 30/20, diagnose then treat; the base carries the first number).
-- Wardrobe & Grooming prints no percentage in this book, so it gets no row.
--
-- Guarded: only a non-NULL array lacking "splicers" is touched, and the
-- skill_system_bases rows are INSERT OR IGNORE on (skill_name, system), each
-- only where the skill row exists. A re-run is a no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'splicers')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"splicers"') = 0
   AND name IN (
   'Barter', 'Creative Writing', 'Cryptography', 'Language: Other', 'Literacy: Other',
   'Public Speaking', 'Sign Language', 'Sing', 'Language: Native Tongue', 'Literacy: Native Language',
   'Appraise Goods', 'Begging', 'Brewing', 'Cook', 'Dance',
   'Fishing', 'Gardening', 'Play Musical Instrument', 'Sewing', 'Wardrobe & Grooming',
   'Detect Ambush', 'Detect Concealment', 'Disguise', 'Escape Artist', 'Forgery',
   'Impersonation', 'Intelligence', 'Interrogation', 'Pick Locks', 'Pick Pockets',
   'Sniper', 'Tracking (people)', 'Wilderness Survival',
   'Animal Husbandry', 'Brewing: Medicinal', 'Field Surgery', 'First Aid', 'Forensics',
   'Holistic Medicine', 'Paramedic', 'Medical Doctor', 'Pathology', 'Psychology',
   'Toxicology', 'Veterinary Science',
   'Camouflage', 'Demolitions', 'Demolitions Disposal', 'Demolitions: Underwater', 'Military Etiquette',
   'Military Fortification', 'Parachuting', 'Recognize Weapon Quality', 'Surveillance', 'Trap Construction'
   );

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'splicers', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Literacy: Other' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Splicers p.189' AS source_book
    UNION ALL SELECT 'Gardening', 34, 4, NULL, 'Splicers p.190'
    UNION ALL SELECT 'Holistic Medicine', 30, 5, 'Splicers prints 30%/20% +5%: diagnose, then treat. Base carries the first number.', 'Splicers p.192-193'
  ) v JOIN skills s ON s.name = v.name;

-- Read the result back.
SELECT 'every held skill of this batch carries splicers or reaches every game' AS assertion,
       count(*) AS got, 55 AS want
  FROM skills
 WHERE name IN (
   'Barter', 'Creative Writing', 'Cryptography', 'Language: Other', 'Literacy: Other',
   'Public Speaking', 'Sign Language', 'Sing', 'Language: Native Tongue', 'Literacy: Native Language',
   'Appraise Goods', 'Begging', 'Brewing', 'Cook', 'Dance',
   'Fishing', 'Gardening', 'Play Musical Instrument', 'Sewing', 'Wardrobe & Grooming',
   'Detect Ambush', 'Detect Concealment', 'Disguise', 'Escape Artist', 'Forgery',
   'Impersonation', 'Intelligence', 'Interrogation', 'Pick Locks', 'Pick Pockets',
   'Sniper', 'Tracking (people)', 'Wilderness Survival',
   'Animal Husbandry', 'Brewing: Medicinal', 'Field Surgery', 'First Aid', 'Forensics',
   'Holistic Medicine', 'Paramedic', 'Medical Doctor', 'Pathology', 'Psychology',
   'Toxicology', 'Veterinary Science',
   'Camouflage', 'Demolitions', 'Demolitions Disposal', 'Demolitions: Underwater', 'Military Etiquette',
   'Military Fortification', 'Parachuting', 'Recognize Weapon Quality', 'Surveillance', 'Trap Construction'
   )
   AND (systems IS NULL OR instr(systems, '"splicers"') > 0);

SELECT 'three splicers skill_system_bases rows' AS assertion, count(*) AS got, 3 AS want
  FROM skill_system_bases
 WHERE system = 'splicers' AND skill_name IN ('Literacy: Other', 'Gardening', 'Holistic Medicine');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~695-splicers-skill-tags-a.sql');
