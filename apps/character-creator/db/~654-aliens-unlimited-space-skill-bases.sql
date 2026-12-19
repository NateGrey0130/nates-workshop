-- Aliens Unlimited: Heroes Unlimited bases for the two space skills the catalog
-- already holds (printed 10).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~654-aliens-unlimited-space-skill-bases.sql
--
-- Aliens Unlimited (1999, the Revised printing) prints five new space skills on
-- p.10 (cache p011, page_offset 1; folio confirmed on a 110 dpi render). Three
-- are new rows in ~653-aliens-unlimited-psionics-skills.sql. The other two are
-- held under the Rifts names, tagged ["rifts"] only, on 2026-12-19 (--remote):
--   Space: Spacecraft Mechanics  20% + 5%   the book prints 35% + 5%
--   Space: Space Fighter         50% + 3%   the book prints 50% + 5%
-- They get no second row (planner's recommendation, 2026-12-18). Instead each
-- gets this game's own base in skill_system_bases (migration 061, F83), and
-- heroes-unlimited joins its systems so a Heroes Unlimited character can pick
-- it. The held rows' own figures are untouched.
--
-- A SEPARATE FILE, sorted after the generated one, because rows-sql.mjs writes
-- only INSERT OR IGNORE catalog rows. It sorts after
-- zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which tags both rows ["rifts"] on a
-- clean build, so the update below is not undone by a rebuild.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, and the systems
-- update only where the row still holds exactly ["rifts"]. A re-run is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, source_book)
SELECT 'Space: Spacecraft Mechanics', 'heroes-unlimited', 35, 5, 'Aliens Unlimited p.10'
 WHERE EXISTS (SELECT 1 FROM skills WHERE name = 'Space: Spacecraft Mechanics');
INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, source_book)
SELECT 'Space: Space Fighter', 'heroes-unlimited', 50, 5, 'Aliens Unlimited p.10'
 WHERE EXISTS (SELECT 1 FROM skills WHERE name = 'Space: Space Fighter');

UPDATE skills SET systems = '["rifts","heroes-unlimited"]'
 WHERE name IN ('Space: Spacecraft Mechanics', 'Space: Space Fighter')
   AND systems = '["rifts"]';

-- Read the result back.
SELECT 'both held space skills carry a Heroes Unlimited base from this book' AS assertion,
       count(*) AS got, 2 AS want
  FROM skill_system_bases
 WHERE system = 'heroes-unlimited' AND source_book = 'Aliens Unlimited p.10'
   AND ((skill_name = 'Space: Spacecraft Mechanics' AND base = 35 AND per_level = 5)
     OR (skill_name = 'Space: Space Fighter' AND base = 50 AND per_level = 5));
SELECT 'both held space skills are tagged heroes-unlimited' AS assertion,
       count(*) AS got, 2 AS want
  FROM skills
 WHERE name IN ('Space: Spacecraft Mechanics', 'Space: Space Fighter')
   AND instr(systems, '"heroes-unlimited"') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~654-aliens-unlimited-space-skill-bases.sql');
