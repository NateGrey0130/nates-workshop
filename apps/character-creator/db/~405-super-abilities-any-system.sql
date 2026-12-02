-- Makes every super ability usable by a character of any game, by clearing
-- super_abilities.system to NULL, the value every picker and the validator
-- read as unrestricted.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~405-super-abilities-any-system.sql
--
-- WHY. Every super ability was imported tagged heroes-unlimited, and
-- functions/api/character-creator/_lib/power-picks.js (loadPowerCatalog) keeps
-- a power only when its system is NULL or equals the character's, so a Rifts
-- character - a Skraypers Champion, a Phase World hero - could hold none.
-- Nate's ruling, 2026-12-02 (the Skraypers plan): set system to NULL on all
-- super abilities. Not taken: a code change letting rifts read the HU rows, or
-- leaving rifts without them.
--
-- WHY A TILDE FILE. add-hu-core-super-abilities.sql, add-pu1-super-abilities.sql,
-- add-pu3-super-abilities.sql and ~019-pu2-new-super-abilities.sql all write
-- the tag, so this has to sort after every one of them on a clean build. The
-- tilde number is claimed at merge.
--
-- Guarded on system IS NOT NULL, so a re-run changes nothing.

UPDATE super_abilities SET system = NULL WHERE system IS NOT NULL;

SELECT 'no super ability is restricted to one game' AS assertion,
       count(*) AS got,
       0 AS want
  FROM super_abilities WHERE system IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~405-super-abilities-any-system.sql');
