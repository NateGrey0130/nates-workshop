-- Dead Reign: this game's own base and per-level percentages for the held
-- skills of its Physical to Wilderness categories (printed 193-195).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~687-dead-reign-skill-bases-b.sql
--
-- Dead Reign (2008) prints its skill list on p.192-195 (cache p193-p196,
-- page_offset 1; folios 193 and 194 confirmed on a 110 dpi render, which
-- agreed with the text layer on every figure below). Every figure below also
-- agrees with the Base Skill line of the skill's own description (p.208-218).
--
-- The 94 names with a percentage in these categories (Physical, Rogue,
-- Science, Technical, Transportation, Wilderness; the W.P.s, Hand to Hand,
-- Combat Driving, Hunting and most Physical skills print none) were diffed
-- against production on 2026-12-21 (catalog-diff.mjs --remote --table skills
-- --compare base,per_level). 66 equal the catalog base row, under its own
-- name or the name it is held as, and get nothing here: among them Climb
-- (Climbing), Swim (Swimming), S.C.U.B.A. (SCUBA), Imitate Voice & Sounds,
-- Safecracking (Safe-Cracking), Airplanes: Propeller Types (Airplane),
-- Kayaking & Canoeing (Boat: Paddle Types/Canoe/Kayak), Herding (Herding
-- Cattle), and Recycling, which is a skill apart from Domestic's Recycle.
-- The 28 below differ, each held under the name shown: Aircraft: Helicopter
-- is held as Helicopter, Aircraft: Jet as Jet Aircraft, Boat:
-- Ships/Seamanship as Boat: Ships, Tracked Vehicles as Tracked & Construction
-- Vehicles, and Chemistry: Analytical under the catalog's em-dash name,
-- spliced as char(8212). Production held 22 dead-reign skill_system_bases rows that day,
-- all from ~686 (p.192-193), none for these names.
--
-- The catalog base rows are left alone: production wins on its own rows, and
-- these are this game's figures, read through skill_system_bases (migration
-- 061, F83). A skill printing two percentages keeps the first as its base;
-- the second is in its note.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, each only where
-- the skill row exists. A re-run is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Computer Hacking' AS name, 20 AS base, 5 AS per_level, NULL AS note, 'Dead Reign p.193' AS source_book
    UNION ALL SELECT 'Anthropology', 40, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Archaeology', 40, 5, 'Dead Reign prints 40%/20% +5%. Base carries the first number.', 'Dead Reign p.194'
    UNION ALL SELECT 'Astrophysics', 35, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Biology', 40, 5, NULL, 'Dead Reign p.194'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Botany' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Dead Reign p.194' AS source_book
    UNION ALL SELECT 'Chemistry', 50, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Chemistry ' || char(8212) || ' Analytical', 35, 5, 'Printed as Chemistry: Analytical.', 'Dead Reign p.194'
    UNION ALL SELECT 'Chemistry: Pharmaceutical', 40, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Mathematics: Basic', 72, 3, NULL, 'Dead Reign p.194'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Mathematics: Advanced' AS name, 64 AS base, 2 AS per_level, NULL AS note, 'Dead Reign p.194' AS source_book
    UNION ALL SELECT 'Computer Operation', 60, 3, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Computer Programming', 50, 3, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Excavation', 30, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Firefighting', 40, 5, NULL, 'Dead Reign p.194'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'General Repair & Maintenance' AS name, 45 AS base, 5 AS per_level, NULL AS note, 'Dead Reign p.194' AS source_book
    UNION ALL SELECT 'History', 60, 4, 'Dead Reign prints 60%/40% +4%. Base carries the first number.', 'Dead Reign p.194'
    UNION ALL SELECT 'Leather Working', 45, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Meditation', 30, 5, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Philosophy', 40, 5, NULL, 'Dead Reign p.194'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Helicopter' AS name, 52 AS base, 3 AS per_level, 'Printed as Aircraft: Helicopter.' AS note, 'Dead Reign p.194' AS source_book
    UNION ALL SELECT 'Jet Aircraft', 60, 3, 'Printed as Aircraft: Jet.', 'Dead Reign p.194'
    UNION ALL SELECT 'Automobile', 60, 3, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Bicycling', 60, 3, NULL, 'Dead Reign p.194'
    UNION ALL SELECT 'Truck', 56, 4, NULL, 'Dead Reign p.194'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Boat: Ships' AS name, 35 AS base, 5 AS per_level, 'Printed as Boat: Ships/Seamanship, 35%/20% +5%. Base carries the first number.' AS note, 'Dead Reign p.194' AS source_book
    UNION ALL SELECT 'Tracked & Construction Vehicles', 54, 4, 'Printed as Tracked Vehicles.', 'Dead Reign p.194'
    UNION ALL SELECT 'Preserve Food', 30, 5, NULL, 'Dead Reign p.195'
  ) v JOIN skills s ON s.name = v.name;

-- Read the result back.
SELECT 'every differing Physical-to-Wilderness skill carries a Dead Reign base' AS assertion,
       count(*) AS got, 28 AS want
  FROM skill_system_bases
 WHERE system = 'dead-reign'
   AND (source_book IN ('Dead Reign p.194', 'Dead Reign p.195')
     OR (source_book = 'Dead Reign p.193' AND skill_name = 'Computer Hacking'));
SELECT 'spot values: Mathematics: Basic 72/3, Jet Aircraft 60/3, Boat: Ships 35/5, Preserve Food 30/5' AS assertion,
       count(*) AS got, 4 AS want
  FROM skill_system_bases
 WHERE system = 'dead-reign'
   AND ((skill_name = 'Mathematics: Basic' AND base = 72 AND per_level = 3)
     OR (skill_name = 'Jet Aircraft' AND base = 60 AND per_level = 3)
     OR (skill_name = 'Boat: Ships' AND base = 35 AND per_level = 5)
     OR (skill_name = 'Preserve Food' AND base = 30 AND per_level = 5));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~687-dead-reign-skill-bases-b.sql');
