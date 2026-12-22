-- Revised Ninjas & Superspies: this game's own base and per-level percentages
-- for every held skill whose printed figures differ from skills.base
-- (printed 37-46).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~705-ninjas-and-superspies-skill-bases.sql
--
-- Revised Ninjas & Superspies (1990) prints its skill descriptions on p.37-46
-- (cache p038-p047, page_offset 1; folios 37-41 and 44-46 confirmed on
-- renders). Every figure below that does not equal the heroes-unlimited
-- override was read off a render, and agreed with the text layer.
--
-- 91 held names with a printed percentage were diffed against production on
-- 2026-12-22 (catalog-diff.mjs --remote --table skills --compare
-- base,per_level): 14 equal the catalog base row and get nothing here, 77
-- differ and are below. Of the 77, 59 equal this skill's heroes-unlimited
-- skill_system_bases row exactly; Prowl and Automobile differ from it; 16 have
-- none. The creator reads skill_system_bases for the character's exact system
-- (catalogs.js), with no fallback to heroes-unlimited, so the HU-equal rows
-- are carried here too. Book names differing from the catalog's are noted on
-- the row (Printed as ...). The 36 true gaps and the W.P.s, which print no
-- percentage, are not here; production held no heroes-unlimited W.P.
-- level_bonuses row for a W.P. this book prints.
--
-- Prowl: this book prints 46% +4% (p.44, render); Revised Heroes Unlimited
-- prints 46% +8% (p.34, render), which is what production's heroes-unlimited
-- row holds, so that row is left alone.
--
-- The catalog base rows are left alone: production wins on its own rows, and
-- these are this game's figures, read through skill_system_bases (migration
-- 061, F83). A skill printing two percentages keeps the first as its base;
-- the second is in its note.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, each only where
-- the skill row exists. A re-run is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Cryptography' AS name, 30 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.37' AS source_book
    UNION ALL SELECT 'Electronic Countermeasures', 45, 5, 'Printed as Electronic Counter-Measures.', 'Ninjas & Superspies p.37'
    UNION ALL SELECT 'Laser Communications', 40, 5, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Optic Systems', 50, 5, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Radar/Sonar Operations', 45, 5, 'Printed as Radar/Sonar Operation.', 'Ninjas & Superspies p.38'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Radio: Basic' AS name, 50 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.38' AS source_book
    UNION ALL SELECT 'Radio: Scramblers', 40, 5, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Surveillance', 40, 5, 'Printed as Surveillance Systems.', 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'T.V./Video', 40, 5, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Computer Operation', 60, 5, NULL, 'Ninjas & Superspies p.38'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Computer Programming' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.38' AS source_book
    UNION ALL SELECT 'Bonsai', 65, 4, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Cook', 50, 6, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Dance', 40, 6, NULL, 'Ninjas & Superspies p.38'
    UNION ALL SELECT 'Gardening', 50, 3, NULL, 'Ninjas & Superspies p.38'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Fishing' AS name, 60 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.39' AS source_book
    UNION ALL SELECT 'Poetry (Haiku)', 50, 5, NULL, 'Ninjas & Superspies p.39'
    UNION ALL SELECT 'Sing', 40, 5, NULL, 'Ninjas & Superspies p.39'
    UNION ALL SELECT 'Spelunking', 55, 5, NULL, 'Ninjas & Superspies p.39'
    UNION ALL SELECT 'Basic Electronics', 40, 5, NULL, 'Ninjas & Superspies p.39'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Computer Repair' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.39' AS source_book
    UNION ALL SELECT 'Electrical Engineer', 45, 5, NULL, 'Ninjas & Superspies p.39'
    UNION ALL SELECT 'Concealment', 20, 5, NULL, 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Detect Ambush', 40, 5, 'Printed as Detect Ambushes.', 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Detect Concealment', 30, 5, NULL, 'Ninjas & Superspies p.40'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Disguise' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.40' AS source_book
    UNION ALL SELECT 'Forgery', 30, 5, NULL, 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Imitate Voices & Sounds', 45, 5, 'Printed as Imitate Voice.', 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Impersonation', 40, 4, 'Prints 40% for general personnel and 20% for a specific individual, +4% per level. Base carries the first number.', 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Interrogation', 40, 5, NULL, 'Ninjas & Superspies p.40'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Land Navigation' AS name, 40 AS base, 4 AS per_level, NULL AS note, 'Ninjas & Superspies p.40' AS source_book
    UNION ALL SELECT 'Palming', 25, 5, NULL, 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Pick Locks', 35, 5, NULL, 'Ninjas & Superspies p.40'
    UNION ALL SELECT 'Pick Pockets', 30, 5, NULL, 'Ninjas & Superspies p.41'
    UNION ALL SELECT 'Safe-Cracking', 50, 2, NULL, 'Ninjas & Superspies p.41'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Tracking (people)' AS name, 30 AS base, 5 AS per_level, 'Printed as Tracking.' AS note, 'Ninjas & Superspies p.41' AS source_book
    UNION ALL SELECT 'Wilderness Survival', 40, 5, NULL, 'Ninjas & Superspies p.41'
    UNION ALL SELECT 'Automotive Mechanics', 50, 3, NULL, 'Ninjas & Superspies p.41'
    UNION ALL SELECT 'Aircraft Mechanics', 45, 3, NULL, 'Ninjas & Superspies p.41'
    UNION ALL SELECT 'Basic Mechanics', 40, 4, NULL, 'Ninjas & Superspies p.41'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Mechanical Engineer' AS name, 45 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.41' AS source_book
    UNION ALL SELECT 'First Aid', 50, 5, NULL, 'Ninjas & Superspies p.42'
    UNION ALL SELECT 'Paramedic', 50, 6, NULL, 'Ninjas & Superspies p.42'
    UNION ALL SELECT 'Medical Doctor', 70, 3, 'Prints 70/60% +3%: diagnosis, then treatment. Base carries the first number.', 'Ninjas & Superspies p.42'
    UNION ALL SELECT 'Pathology', 45, 5, NULL, 'Ninjas & Superspies p.42'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Military: Tanks & APCs' AS name, 50 AS base, 4 AS per_level, 'Printed as Pilot Tank.' AS note, 'Ninjas & Superspies p.42' AS source_book
    UNION ALL SELECT 'Climbing', 50, 8, NULL, 'Ninjas & Superspies p.43'
    UNION ALL SELECT 'Prowl', 46, 4, 'Read on a render: this book prints 46% +4%; Revised Heroes Unlimited p.34 prints 46% +8%.', 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Swimming', 50, 8, NULL, 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Automobile', 90, 3, 'Printed as Pilot Automobile: automatic transmission 90% +3%, standard 82% +4%. Base carries the automatic figure.', 'Ninjas & Superspies p.44'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Combat Driving' AS name, 30 AS base, 5 AS per_level, 'Printed as Offensive Driving.' AS note, 'Ninjas & Superspies p.44' AS source_book
    UNION ALL SELECT 'Truck', 60, 4, NULL, 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Tracked & Construction Vehicles', 40, 3, 'Printed as Pilot Heavy Machinery.', 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Airplane', 70, 4, NULL, 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Boat: Sail Type', 60, 4, 'Printed as Boats: Sail Type.', 'Ninjas & Superspies p.44'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Boat: Motor, Race & Hydrofoil' AS name, 60 AS base, 4 AS per_level, 'Printed as Boats: Motor Type.' AS note, 'Ninjas & Superspies p.44' AS source_book
    UNION ALL SELECT 'Boat: Submersibles', 50, 4, 'Printed as Submarines.', 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Helicopter', 60, 4, 'Printed as Basic Helicopter.', 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Military: Combat Helicopter', 52, 4, 'Printed as Combat Helicopter.', 'Ninjas & Superspies p.44'
    UNION ALL SELECT 'Jet Aircraft', 60, 4, 'Printed as Jet.', 'Ninjas & Superspies p.44'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Military: Jet Fighters' AS name, 50 AS base, 4 AS per_level, 'Printed as Fighter Jet.' AS note, 'Ninjas & Superspies p.44' AS source_book
    UNION ALL SELECT 'Navigation', 60, 5, NULL, 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Sensory Equipment', 40, 5, 'Printed as Read Sensory Equipment.', 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Weapon Systems', 50, 2, NULL, 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Biology', 40, 5, NULL, 'Ninjas & Superspies p.45'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Botany' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Ninjas & Superspies p.45' AS source_book
    UNION ALL SELECT 'Chemistry', 50, 5, NULL, 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Chemistry ' || char(8212) || ' Analytical', 45, 5, NULL, 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Mathematics: Basic', 80, 2, NULL, 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Mathematics: Advanced', 64, 4, NULL, 'Ninjas & Superspies p.45'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Art' AS name, 40 AS base, 4 AS per_level, NULL AS note, 'Ninjas & Superspies p.45' AS source_book
    UNION ALL SELECT 'Language: Other', 55, 5, 'Printed as Language; one language per selection.', 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Photography', 50, 5, NULL, 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Creative Writing', 34, 4, 'Printed as Writing.', 'Ninjas & Superspies p.45'
    UNION ALL SELECT 'Begging', 30, 2, NULL, 'Ninjas & Superspies p.46'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'ninjas-and-superspies', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Fasting' AS name, 54 AS base, 4 AS per_level, NULL AS note, 'Ninjas & Superspies p.46' AS source_book
    UNION ALL SELECT 'Philosophy', 80, 2, 'Printed as Philosophies: one oriental philosophy (Confucianism, Buddhism, Tibetan Lore, Taoism, Shinto or Zen).', 'Ninjas & Superspies p.46'
  ) v JOIN skills s ON s.name = v.name;

-- Read the result back.
SELECT 'every differing held skill carries a Ninjas & Superspies base' AS assertion,
       count(*) AS got, 77 AS want
  FROM skill_system_bases
 WHERE system = 'ninjas-and-superspies' AND source_book LIKE 'Ninjas & Superspies p.%';
SELECT 'spot values: Prowl 46/4, Automobile 90/3, Safe-Cracking 50/2, Philosophy 80/2' AS assertion,
       count(*) AS got, 4 AS want
  FROM skill_system_bases
 WHERE system = 'ninjas-and-superspies'
   AND ((skill_name = 'Prowl' AND base = 46 AND per_level = 4)
     OR (skill_name = 'Automobile' AND base = 90 AND per_level = 3)
     OR (skill_name = 'Safe-Cracking' AND base = 50 AND per_level = 2)
     OR (skill_name = 'Philosophy' AND base = 80 AND per_level = 2));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~705-ninjas-and-superspies-skill-bases.sql');
