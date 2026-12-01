-- Tags Rifts Dimension Book 3: Phase World Sourcebook's one skill, Pilot:
-- Intruder Ships, with its game, AFTER the scripts that clear and re-tag
-- skills.systems.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~404-phase-world-sourcebook-skill-systems.sql
--
-- WHY A SEPARATE FILE - the ~023 Skudasa reason.
-- add-phase-world-sourcebook-intruder-beast-class.sql writes the row tagged
-- ["rifts"], which is what production keeps. On a clean build that file sorts
-- first, fix-pf-armor-and-cross-system-gear.sql then sets systems = NULL on
-- every skill, and zzzzzzzzzzzzzzzz-tag-skill-systems.sql re-tags only the
-- rows it names, so regression counted 93 untagged skills where it pins 92.
-- The tilde number is claimed at merge.
--
-- Guarded on systems IS NULL, so in production this changes nothing.

UPDATE skills SET systems = '["rifts"]'
 WHERE systems IS NULL
   AND source_book LIKE 'Rifts Dimension Book 3: Phase World Sourcebook p.%';

SELECT 'the 1 Phase World Sourcebook skill is tagged Rifts' AS assertion,
       count(*) AS got,
       1 AS want
  FROM skills WHERE source_book LIKE 'Rifts Dimension Book 3: Phase World Sourcebook p.%' AND systems = '["rifts"]';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~404-phase-world-sourcebook-skill-systems.sql');
