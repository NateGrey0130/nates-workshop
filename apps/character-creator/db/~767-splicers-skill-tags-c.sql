-- Splicers: tag the held Weapon Proficiencies described on printed 203-206 with
-- this game's system, and carry this game's schedule where it differs.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~767-splicers-skill-tags-c.sql
--
-- Splicers (2004) lists 26 W.P.s on p.188 (cache p189, page_offset 1) and
-- describes them on p.203-206. Every schedule was read in the text layer and
-- again on a render, and compared level by level with production's held row on
-- 2026-12-22: 5 true gaps added by ~766-splicers-new-skills-c.sql, 21 held.
-- W.P. Forked/Trident on the list is W.P. Forked in the text; the list's
-- W.P. Spear (& Trident) is W.P. Spear, and W.P. Targeting (& Thrown Weapons)
-- is W.P. Targeting. W.P. Trident is a Rifts Underseas skill of its own and is
-- not tagged.
--
-- W.P. BATTLE AXE IS W.P. AXE, not a row. Both give +1 to strike and parry at
-- levels 2, 5, 8, 12 and 15 and +1 to strike when thrown at 5, 8 and 12, with
-- the same damage by size. This book words the second bonus "when thrown or to
-- parry"; its three levels already give a parry bonus in the first clause, so
-- it is read as the same one and not added again. The splicers row for W.P. Axe
-- keeps the catalog's 0 and 0 and exists to carry the printed name.
--
-- Of the 21, 16 had a systems array without splicers and 5 had systems NULL
-- (Archery, Blunt, Chain, Knife, Sword: they already reach every game and are left
-- NULL).
--
-- FIVE SCHEDULES go in skill_system_bases.level_bonuses, which REPLACES the held
-- schedule for this game only (migration 075, F102). Bola, Net and Rope print
-- different levels. Lance and Siege Weapons have no stored schedule on the held
-- row, only prose. The other 15 match the held schedule and get none.
--
-- A SEPARATE FILE sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which
-- sets systems on a clean build, so this tag is not undone by a rebuild. No
-- held row is changed except for the tag: production wins for every other game.
--
-- Guarded: only a non-NULL array lacking "splicers" is touched, and the
-- skill_system_bases rows are INSERT OR IGNORE on (skill_name, system), each
-- only where the skill row exists. A re-run is a no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'splicers')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"splicers"') = 0
   AND name IN (
   'W.P. Axe', 'W.P. Bola', 'W.P. Forked', 'W.P. Grappling Hook', 'W.P. Lance',
   'W.P. Net', 'W.P. Paired Weapons', 'W.P. Pole Arm', 'W.P. Quick Draw', 'W.P. Rope',
   'W.P. Shield', 'W.P. Siege Weapons', 'W.P. Spear', 'W.P. Staff', 'W.P. Targeting',
   'W.P. Whip'
   );

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT name, 'splicers', 0, 0, 'Splicers prints this as W.P. Battle Axe, large axes and picks, with the same schedule as the catalog row.', 'Splicers p.203'
  FROM skills WHERE name = 'W.P. Axe';

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, level_bonuses, note, source_book)
SELECT name, 'splicers',
  '[{"level":1,"applies_when":"with a bola","combat":{"strike":1}},{"level":1,"note":"A hit entangles the legs: no initiative, -1 to strike and parry, -6 to dodge, speed down 80%, and 1D4 melee attacks to untangle. No damage as a rule; 2D4 with ceramic or stone tips, 3D6 M.D. for an explosive bola."},{"level":2,"applies_when":"with a bola","combat":{"disarm":1,"entangle":1}},{"level":4,"applies_when":"with a bola","combat":{"disarm":1,"entangle":1}},{"level":8,"applies_when":"with a bola","combat":{"disarm":1,"entangle":1}},{"level":12,"applies_when":"with a bola","combat":{"disarm":1,"entangle":1}},{"level":14,"applies_when":"with a bola","combat":{"disarm":1,"entangle":1}}]',
  'Splicers prints one flat +1 to strike, and +1 to disarm and entangle at levels 2, 4, 8, 12 and 14.',
  'Splicers p.204'
  FROM skills WHERE name = 'W.P. Bola';

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, level_bonuses, note, source_book)
SELECT name, 'splicers',
  '[{"level":1,"applies_when":"with a lance","combat":{"strike":1}},{"level":1,"note":"2D8 damage, normally used from horseback. A natural 19 or 20 with a lance strike from horseback does triple damage, not double. Cannot be thrown."},{"level":3,"applies_when":"with a lance","combat":{"parry":1}},{"level":4,"applies_when":"with a lance","combat":{"strike":1}},{"level":7,"applies_when":"with a lance","combat":{"strike":1,"parry":1}},{"level":10,"applies_when":"with a lance","combat":{"strike":1}},{"level":12,"applies_when":"with a lance","combat":{"parry":1}},{"level":13,"applies_when":"with a lance","combat":{"strike":1}}]',
  'Splicers prints the lance as an ordinary W.P. with its own schedule: +1 to strike at levels 1, 4, 7, 10 and 13, +1 to parry at levels 3, 7 and 12. No Knight or Palladin limit is printed.',
  'Splicers p.204'
  FROM skills WHERE name = 'W.P. Lance';

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, level_bonuses, note, source_book)
SELECT name, 'splicers',
  '[{"level":2,"applies_when":"with a net","combat":{"strike":1,"entangle":1,"parry":1}},{"level":4,"applies_when":"with a net","combat":{"parry":1}},{"level":5,"applies_when":"with a net","combat":{"strike":1,"entangle":1}},{"level":8,"applies_when":"with a net","combat":{"parry":1}},{"level":9,"applies_when":"with a net","combat":{"strike":1,"entangle":1}},{"level":12,"applies_when":"with a net","combat":{"strike":1,"entangle":1,"parry":1}},{"level":15,"applies_when":"with a net","combat":{"strike":1,"entangle":1}}]',
  'Splicers prints +1 to strike or entangle at levels 2, 5, 9, 12 and 15, and +1 to parry at levels 2, 4, 8 and 12. The snaring rules are the same as the catalog note.',
  'Splicers p.204-205'
  FROM skills WHERE name = 'W.P. Net';

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, level_bonuses, note, source_book)
SELECT name, 'splicers',
  '[{"level":1,"applies_when":"with a rope","combat":{"entangle":1}},{"level":1,"note":"Lasso and lariat use. A trip costs the victim initiative and one melee attack; a roped victim cannot run or use the arms. Strangling does not work on Host Armor. Cannot be used to parry."},{"level":4,"applies_when":"with a rope","combat":{"entangle":1}},{"level":8,"applies_when":"with a rope","combat":{"entangle":1}},{"level":12,"applies_when":"with a rope","combat":{"entangle":1}},{"level":15,"applies_when":"with a rope","combat":{"entangle":1}}]',
  'Splicers prints +1 to entangle or lasso at levels 1, 4, 8, 12 and 15, and no strike or disarm bonus.',
  'Splicers p.205'
  FROM skills WHERE name = 'W.P. Rope';

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, level_bonuses, note, source_book)
SELECT name, 'splicers',
  '[{"level":2,"applies_when":"with a siege weapon","combat":{"strike":1}},{"level":5,"applies_when":"with a siege weapon","combat":{"strike":1}},{"level":9,"applies_when":"with a siege weapon","combat":{"strike":1}},{"level":12,"applies_when":"with a siege weapon","combat":{"strike":1}}]',
  'The same schedule the catalog row holds as prose: +1 to strike at levels 2, 5, 9 and 12. In Splicers siege engines are often loaded with M.D. rounds.',
  'Splicers p.206'
  FROM skills WHERE name = 'W.P. Siege Weapons';

-- Read the result back.
SELECT 'every held W.P. of this batch carries splicers or reaches every game' AS assertion,
       count(*) AS got, 21 AS want
  FROM skills
 WHERE name IN (
   'W.P. Archery', 'W.P. Blunt', 'W.P. Chain', 'W.P. Knife', 'W.P. Sword',
   'W.P. Axe', 'W.P. Bola', 'W.P. Forked', 'W.P. Grappling Hook', 'W.P. Lance',
   'W.P. Net', 'W.P. Paired Weapons', 'W.P. Pole Arm', 'W.P. Quick Draw', 'W.P. Rope',
   'W.P. Shield', 'W.P. Siege Weapons', 'W.P. Spear', 'W.P. Staff', 'W.P. Targeting',
   'W.P. Whip'
   )
   AND (systems IS NULL OR instr(systems, '"splicers"') > 0);

SELECT 'six splicers W.P. skill_system_bases rows, five with a schedule' AS assertion,
       count(*) AS got, 6 AS want, count(level_bonuses) AS schedules, 5 AS want_schedules
  FROM skill_system_bases
 WHERE system = 'splicers' AND skill_name IN (
   'W.P. Axe', 'W.P. Bola', 'W.P. Lance', 'W.P. Net', 'W.P. Rope',
   'W.P. Siege Weapons'
   );

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~767-splicers-skill-tags-c.sql');
