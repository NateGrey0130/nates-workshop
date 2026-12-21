-- Dead Reign: this game's own base and per-level percentages for the held
-- skills of its Communication to Military categories (printed 192-193).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~686-dead-reign-skill-bases-a.sql
--
-- Dead Reign (2008) prints its skill list on p.192-194 (cache p193-p195,
-- page_offset 1; folios 192 and 193 confirmed on a 130 dpi render, which
-- agreed with the text layer on every figure below). p.192 says its bases run
-- higher than other Palladium games' because of a modern education.
--
-- The 83 names with a percentage in these eight categories (Sniper and Forced
-- March print none; Sing is listed twice) were diffed against production on
-- 2026-12-21 (catalog-diff.mjs --remote --table skills --compare
-- base,per_level). 61 equal the catalog base row and get nothing here. The 22
-- below differ, each held under the name shown (Aircraft: Jet Fighters is held
-- as Military: Jet Fighters, APCs & Tanks as Military: Tanks & APCs). Munitions
-- Expert and Field Armorer are dead-reign rows of their own (~685) and match.
-- Production held no dead-reign skill_system_bases row that day.
--
-- The catalog base rows are left alone: production wins on its own rows, and
-- these are this game's figures, read through skill_system_bases (migration
-- 061, F83). Literacy: Native Language is 40/5 in the base row and 80/2 here;
-- Language: Native Tongue is 98/0 there and 88/1 here. A skill printing two
-- percentages keeps the first as its base; the second is in its note.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, each only where
-- the skill row exists. A re-run is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Language: Native Tongue' AS name, 88 AS base, 1 AS per_level, NULL AS note, 'Dead Reign p.192' AS source_book
    UNION ALL SELECT 'Language: Other', 50, 3, NULL, 'Dead Reign p.192'
    UNION ALL SELECT 'Literacy: Native Language', 80, 2, NULL, 'Dead Reign p.192'
    UNION ALL SELECT 'Literacy: Other', 40, 5, NULL, 'Dead Reign p.192'
    UNION ALL SELECT 'Performance', 25, 5, NULL, 'Dead Reign p.192'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Radio: Basic' AS name, 50 AS base, 5 AS per_level, NULL AS note, 'Dead Reign p.192' AS source_book
    UNION ALL SELECT 'T.V./Video', 35, 5, NULL, 'Dead Reign p.192'
    UNION ALL SELECT 'Computer Repair', 30, 5, NULL, 'Dead Reign p.192'
    UNION ALL SELECT 'Electrical Engineer', 35, 5, NULL, 'Dead Reign p.192'
    UNION ALL SELECT 'Horsemanship: Exotic Animals', 30, 4, 'Dead Reign prints 30%/20% +4%. Base carries the first number.', 'Dead Reign p.193'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Aircraft Mechanics' AS name, 50 AS base, 4 AS per_level, NULL AS note, 'Dead Reign p.193' AS source_book
    UNION ALL SELECT 'Automotive Mechanics', 60, 3, NULL, 'Dead Reign p.193'
    UNION ALL SELECT 'Basic Mechanics', 40, 5, NULL, 'Dead Reign p.193'
    UNION ALL SELECT 'Locksmith', 35, 5, NULL, 'Dead Reign p.193'
    UNION ALL SELECT 'Mechanical Engineer', 30, 5, NULL, 'Dead Reign p.193'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Robot Mechanics' AS name, 30 AS base, 5 AS per_level, NULL AS note, 'Dead Reign p.193' AS source_book
    UNION ALL SELECT 'Weapons Engineer', 30, 5, NULL, 'Dead Reign p.193'
    UNION ALL SELECT 'Animal Husbandry', 40, 5, NULL, 'Dead Reign p.193'
    UNION ALL SELECT 'Holistic Medicine', 30, 5, 'Dead Reign prints 30%/20% +5%. Base carries the first number.', 'Dead Reign p.193'
    UNION ALL SELECT 'Medical Doctor', 60, 4, 'Dead Reign prints 60%/50% +4% in the skill list; its description says +5% per level (p.203). The list is the authority.', 'Dead Reign p.193'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'dead-reign', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Military: Jet Fighters' AS name, 50 AS base, 3 AS per_level, 'Printed as Aircraft: Jet Fighters.' AS note, 'Dead Reign p.193' AS source_book
    UNION ALL SELECT 'Military: Tanks & APCs', 50, 3, 'Printed as APCs & Tanks.', 'Dead Reign p.193'
  ) v JOIN skills s ON s.name = v.name;

-- Read the result back.
SELECT 'every differing Communication-to-Military skill carries a Dead Reign base' AS assertion,
       count(*) AS got, 22 AS want
  FROM skill_system_bases
 WHERE system = 'dead-reign' AND source_book IN ('Dead Reign p.192', 'Dead Reign p.193');
SELECT 'spot values: Literacy 80/2, Automotive 60/3, Medical Doctor 60/4, Tanks 50/3' AS assertion,
       count(*) AS got, 4 AS want
  FROM skill_system_bases
 WHERE system = 'dead-reign'
   AND ((skill_name = 'Literacy: Native Language' AND base = 80 AND per_level = 2)
     OR (skill_name = 'Automotive Mechanics' AND base = 60 AND per_level = 3)
     OR (skill_name = 'Medical Doctor' AND base = 60 AND per_level = 4)
     OR (skill_name = 'Military: Tanks & APCs' AND base = 50 AND per_level = 3));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~686-dead-reign-skill-bases-a.sql');
