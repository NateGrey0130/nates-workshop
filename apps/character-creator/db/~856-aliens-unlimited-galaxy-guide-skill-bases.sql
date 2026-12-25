-- Aliens Unlimited Galaxy Guide: Heroes Unlimited bases for three skills the
-- catalog already holds under a Rifts tag only (printed 201, 202, 204).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~856-aliens-unlimited-galaxy-guide-skill-bases.sql
--
-- The book (2001) is cache page_offset 1; the figures were read off 120 dpi
-- renders of printed 201, 202 and 204. Held on 2026-12-25 (--remote), each tagged
-- ["rifts"] only and with no Heroes Unlimited base:
--   Cyberjacking          50% + 3%   the book prints 25% + 5%
--   M.D. in Cybernetics   40% + 5%   Cybernetics M.D., 60/50% + 5%
--   Lore: Galactic/Alien  25% + 5%   Lore: Alien, 30% + 5%
-- They get no second row (Nate's ruling, 2026-12-20). Each gets this game's own
-- base in skill_system_bases (migration 061, F83), and heroes-unlimited joins
-- its systems so a Heroes Unlimited character can pick it. The held rows' own
-- figures are untouched. The book lists Cyberjacking under Military, Rogue and
-- Technical alike, one skill; the held row's Technical category stays.
--
-- A SEPARATE FILE, sorted after the generated one, because rows-sql.mjs writes
-- only INSERT OR IGNORE catalog rows. It sorts after
-- zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which tags these rows on a clean
-- build, so the update below is not undone by a rebuild.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, and the systems
-- update only where the row still holds exactly ["rifts"]. A re-run is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'heroes-unlimited', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Cyberjacking' AS name, 25 AS base, 5 AS per_level, 'Printed under Military, Rogue and Technical as one skill. Only the direct link between mind and machine: using the computer still needs Computer Operation and Computer Programming.' AS note, 'Aliens Unlimited Galaxy Guide p.202' AS source_book
    UNION ALL SELECT 'M.D. in Cybernetics', 60, 5, 'Printed as Cybernetics M.D., 60/50% +5%. Base carries the first number. Requires a Medical Program and an M.D., with Biology, Pathology, Chemistry, Basic or Advanced Mathematics and Literacy. Alien patients are at -40%, or -10% with Xeno-Biology.', 'Aliens Unlimited Galaxy Guide p.201-202'
    UNION ALL SELECT 'Lore: Galactic/Alien', 30, 5, 'Printed as Lore: Alien.', 'Aliens Unlimited Galaxy Guide p.204'
  ) v JOIN skills s ON s.name = v.name;

UPDATE skills SET systems = '["rifts","heroes-unlimited"]'
 WHERE name IN ('Cyberjacking', 'M.D. in Cybernetics', 'Lore: Galactic/Alien')
   AND systems = '["rifts"]';

-- Read the result back.
SELECT 'three held skills carry a Heroes Unlimited base from this book' AS assertion,
       count(*) AS got, 3 AS want
  FROM skill_system_bases
 WHERE system = 'heroes-unlimited'
   AND ((skill_name = 'Cyberjacking' AND base = 25 AND per_level = 5)
     OR (skill_name = 'M.D. in Cybernetics' AND base = 60 AND per_level = 5)
     OR (skill_name = 'Lore: Galactic/Alien' AND base = 30 AND per_level = 5));
SELECT 'three held skills are tagged heroes-unlimited' AS assertion,
       count(*) AS got, 3 AS want
  FROM skills
 WHERE name IN ('Cyberjacking', 'M.D. in Cybernetics', 'Lore: Galactic/Alien')
   AND instr(systems, '"heroes-unlimited"') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~856-aliens-unlimited-galaxy-guide-skill-bases.sql');
