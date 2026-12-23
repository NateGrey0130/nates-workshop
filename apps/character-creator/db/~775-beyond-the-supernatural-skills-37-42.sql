-- Beyond the Supernatural (1st edition): the held skills described on printed
-- 37-42. Tag them with this game's system, and carry this game's own figures.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- and adds rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~775-beyond-the-supernatural-skills-37-42.sql
--
-- The book is a two-up scan: printed F is cache p(floor(F/2)+1), even folios on
-- the left half. Every figure was read off a 230 dpi render, folios confirmed.
-- Sorts after ~774-beyond-the-supernatural-new-skills.sql, which adds the 7 true gaps.
--
-- Diffed against production on 2026-12-23 (catalog-diff.mjs --remote --table
-- skills --compare base,per_level). Sleight of Hand, a gap when the book was
-- surveyed, is held since the Splicers import, so it is tagged here and not
-- added. Held under other names: Motorcycle as Motorcycles & Snowmobiles,
-- Boats: Motor Type as Boat: Motor, Race & Hydrofoil, Jet as Jet Aircraft,
-- Fighter Jet as Military: Jet Fighters, Navigation - Space as Navigation:
-- Stellar, Read Sensory Equipment as Sensory Equipment, Language as Language:
-- Other, Writing as Creative Writing, W.P. Semi & Fully Automatic Rifle as
-- W.P. Automatic and Semi-automatic Rifles, W.P. Rifle as W.P. Rifles (the
-- alias catalog-diff carries), W.P. Heavy as W.P. Heavy Military Weapons and
-- not W.P. Heavy M.D. Weapons.
--
-- Part 1, systems. 41 held rows have a systems array without
-- beyond-the-supernatural; the tag is appended to whatever the row holds. A
-- NULL systems already reaches every game and is left NULL.
--
-- Part 2, skill_system_bases, 52 rows. A held skill printing a different base
-- or per-level gets this game's (migration 061, F83); a W.P. or a skill with
-- a different schedule gets level_bonuses, which replaces the held one
-- (migration 075, F102). Wrestling, Escape Artist, Sleight of Hand and W.P.
-- Staff carry the held figure and a note. Language prints one figure for
-- every language, so it is on Language: Other and on the 8 real-world
-- languages the Language program offers. Equal to the held row, so no row
-- here: SCUBA, Motorcycles & Snowmobiles, Astrophysics, Lore: Geomancy or
-- Lines of Power, Lore: Religion, W.P. Revolver, W.P. Automatic Pistol, W.P.
-- Automatic and Semi-automatic Rifles, W.P. Heavy Military Weapons, W.P.
-- Energy Pistol, W.P. Energy Rifle. The six modern W.P.s among those hold
-- this book's schedule already: +3 aimed (+4 revolver), +1 burst, +1 at
-- levels 4, 7, 10 and 13 (p.41).
--
-- Part 3. Seven skills are printed again under Stage Magic (p.39) with a
-- different base. The key holds one row per skill and game, and ~708 gave it
-- the Espionage figure, so the Stage Magic figure goes in the note of this
-- book's own row. Escape Artist had none and gets one in part 2.
--
-- Guarded: the tag only where it is lacking, INSERT OR IGNORE on the
-- (skill_name, system) key, the note only where it is NULL. A re-run is a no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'beyond-the-supernatural')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"beyond-the-supernatural"') = 0
   AND name IN (
   'Airplane', 'Anthropology', 'Archaeology', 'Astronomy', 'Astrophysics', 'Automobile',
   'Boat: Motor, Race & Hydrofoil', 'Boat: Sail Type', 'Chemistry',
   'Chemistry ' || char(8212) || ' Analytical', 'Chemistry: Pharmaceutical', 'Creative Writing',
   'Helicopter', 'History', 'Jet Aircraft', 'Juggling', 'Lore: Demons & Monsters',
   'Lore: Geomancy or Lines of Power', 'Lore: Religion', 'Military: Combat Helicopter',
   'Military: Jet Fighters', 'Motorcycles & Snowmobiles', 'Navigation: Stellar', 'Photography',
   'Psychology', 'Research', 'SCUBA', 'Sensory Equipment', 'Sleight of Hand', 'Truck',
   'W.P. Automatic Pistol', 'W.P. Automatic and Semi-automatic Rifles', 'W.P. Energy Pistol',
   'W.P. Energy Rifle', 'W.P. Heavy Military Weapons', 'W.P. Revolver', 'W.P. Rifles', 'W.P. Staff',
   'W.P. Submachine-Gun', 'W.P. Targeting', 'Weapon Systems'
  );

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Swimming' AS name, 50 AS base, 8 AS per_level, NULL AS level_bonuses, '+1 to parry and dodge while in water. Swims 3 x P.S. in yards per melee for P.E. melees.' AS note, 'Beyond the Supernatural (1st edition) p.37' AS source_book
    UNION ALL SELECT 'Wrestling', 0, NULL, NULL, '+2 to roll with punch or fall and 3D6 S.D.C. in this game; pin on 18-20, crush 1D4, body block 1D4.', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Automobile', 76, 4, NULL, NULL, 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Truck', 60, 4, NULL, NULL, 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Airplane', 70, 4, NULL, NULL, 'Beyond the Supernatural (1st edition) p.37'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Boat: Sail Type' AS name, 60 AS base, 4 AS per_level, NULL AS level_bonuses, 'Printed as Boats: Sail Type.' AS note, 'Beyond the Supernatural (1st edition) p.37' AS source_book
    UNION ALL SELECT 'Boat: Motor, Race & Hydrofoil', 60, 4, NULL, 'Printed as Boats: Motor Type; not ships.', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Helicopter', 60, 4, NULL, 'Printed as Basic Helicopter. Counts as two selections as a secondary skill (p.30).', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Military: Combat Helicopter', 52, 4, NULL, 'Printed as Combat Helicopter.', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Jet Aircraft', 60, 4, NULL, 'Printed as Jet.', 'Beyond the Supernatural (1st edition) p.37'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Military: Jet Fighters' AS name, 50 AS base, 4 AS per_level, NULL AS level_bonuses, 'Printed as Fighter Jet.' AS note, 'Beyond the Supernatural (1st edition) p.37' AS source_book
    UNION ALL SELECT 'Navigation', 60, 5, NULL, 'Air, land and water.', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Navigation: Stellar', 60, 5, NULL, 'Printed as Navigation - Space.', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Sensory Equipment', 40, 5, NULL, 'Printed as Read Sensory Equipment.', 'Beyond the Supernatural (1st edition) p.37'
    UNION ALL SELECT 'Weapon Systems', 50, 2, '[{"level":1,"applies_when":"with vehicle or robot weapon systems","combat":{"strike":2}}]', '+2 to strike here, not +1.', 'Beyond the Supernatural (1st edition) p.37-38'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Anthropology' AS name, 35 AS base, 5 AS per_level, NULL AS level_bonuses, NULL AS note, 'Beyond the Supernatural (1st edition) p.38' AS source_book
    UNION ALL SELECT 'Archaeology', 40, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
    UNION ALL SELECT 'Astronomy', 50, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
    UNION ALL SELECT 'Biology', 40, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
    UNION ALL SELECT 'Botany', 40, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Chemistry' AS name, 50 AS base, 5 AS per_level, NULL AS level_bonuses, NULL AS note, 'Beyond the Supernatural (1st edition) p.38' AS source_book
    UNION ALL SELECT 'Chemistry ' || char(8212) || ' Analytical', 45, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
    UNION ALL SELECT 'Chemistry: Pharmaceutical', 40, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
    UNION ALL SELECT 'Mathematics: Basic', 80, 2, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
    UNION ALL SELECT 'Mathematics: Advanced', 64, 4, NULL, NULL, 'Beyond the Supernatural (1st edition) p.38'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Psychology' AS name, 40 AS base, 5 AS per_level, NULL AS level_bonuses, NULL AS note, 'Beyond the Supernatural (1st edition) p.38' AS source_book
    UNION ALL SELECT 'Escape Artist', 30, 5, NULL, 'Taken as a Stage Magic skill the base is 35% (p.39).', 'Beyond the Supernatural (1st edition) p.34'
    UNION ALL SELECT 'Sleight of Hand', 0, NULL, NULL, 'Counts as two skills. One-time bonuses here: +5% Palming, +5% Pick Pockets, +10% Escape Artist, +6% Concealment.', 'Beyond the Supernatural (1st edition) p.39'
    UNION ALL SELECT 'Juggling', 50, 5, '[{"level":1,"combat":{"parry":1}},{"level":1,"applies_when":"with a thrown weapon","combat":{"strike":1}},{"level":1,"note":"Juggling: four attacks per melee with small thrown weapons, five at level 3, six at level 6, seven at level 9. They replace hand to hand that melee. Juggles four items, plus one per level after the first."}]', 'A Stage Magic skill here, with thrown weapon attacks.', 'Beyond the Supernatural (1st edition) p.39-40'
    UNION ALL SELECT 'Art', 40, 4, NULL, NULL, 'Beyond the Supernatural (1st edition) p.40'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'History' AS name, 45 AS base, 5 AS per_level, NULL AS level_bonuses, 'World history. Select one Lore with it; the educational bonus does not apply to that Lore.' AS note, 'Beyond the Supernatural (1st edition) p.40' AS source_book
    UNION ALL SELECT 'Lore: Demons & Monsters', 35, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Language: Other', 55, 5, NULL, 'Printed as Language: speaks, reads and writes one language per selection.', 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Language: Ancient Greek', 55, 5, NULL, 'Printed as Language, one figure for every language: speaks, reads and writes it.', 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Language: Aymara', 55, 5, NULL, 'Printed as Language, one figure for every language: speaks, reads and writes it.', 'Beyond the Supernatural (1st edition) p.40'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Language: Chinese' AS name, 55 AS base, 5 AS per_level, NULL AS level_bonuses, 'Printed as Language, one figure for every language: speaks, reads and writes it.' AS note, 'Beyond the Supernatural (1st edition) p.40' AS source_book
    UNION ALL SELECT 'Language: Mongolian', 55, 5, NULL, 'Printed as Language, one figure for every language: speaks, reads and writes it.', 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Language: Old Norse', 55, 5, NULL, 'Printed as Language, one figure for every language: speaks, reads and writes it.', 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Language: Quechua', 55, 5, NULL, 'Printed as Language, one figure for every language: speaks, reads and writes it.', 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Language: Russian', 55, 5, NULL, 'Printed as Language, one figure for every language: speaks, reads and writes it.', 'Beyond the Supernatural (1st edition) p.40'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'Language: Spanish' AS name, 55 AS base, 5 AS per_level, NULL AS level_bonuses, 'Printed as Language, one figure for every language: speaks, reads and writes it.' AS note, 'Beyond the Supernatural (1st edition) p.40' AS source_book
    UNION ALL SELECT 'Photography', 50, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.40'
    UNION ALL SELECT 'Research', 50, 5, NULL, NULL, 'Beyond the Supernatural (1st edition) p.40-41'
    UNION ALL SELECT 'Creative Writing', 34, 4, NULL, 'Printed as Writing: prose, poems or journalism.', 'Beyond the Supernatural (1st edition) p.41'
    UNION ALL SELECT 'W.P. Blunt', NULL, NULL, '[{"level":1,"applies_when":"with a blunt weapon","combat":{"strike":1,"parry":1}},{"level":4,"applies_when":"with a blunt weapon","combat":{"strike":1,"parry":1}},{"level":8,"applies_when":"with a blunt weapon","combat":{"parry":1}},{"level":1,"note":"Mace, hammer, cudgel, pipe, staff and club."}]', NULL, 'Beyond the Supernatural (1st edition) p.41'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'W.P. Chain' AS name, NULL AS base, NULL AS per_level, '[{"level":1,"applies_when":"with a chain weapon","combat":{"strike":1}},{"level":4,"applies_when":"with a chain weapon","combat":{"strike":1,"parry":1}},{"level":8,"applies_when":"with a chain weapon","combat":{"parry":1}},{"level":1,"note":"Ordinary chain, mace and chain, flail, nunchaku and the like."}]' AS level_bonuses, NULL AS note, 'Beyond the Supernatural (1st edition) p.41' AS source_book
    UNION ALL SELECT 'W.P. Knife', NULL, NULL, '[{"level":1,"applies_when":"throwing a knife","combat":{"strike":1}},{"level":2,"applies_when":"with a knife","combat":{"strike":1,"parry":1}},{"level":5,"applies_when":"with a knife","combat":{"parry":1}},{"level":6,"applies_when":"with a knife","combat":{"strike":1}},{"level":9,"applies_when":"with a knife","combat":{"strike":1}},{"level":1,"note":"All types of knives."}]', NULL, 'Beyond the Supernatural (1st edition) p.41'
    UNION ALL SELECT 'W.P. Sword', NULL, NULL, '[{"level":1,"applies_when":"with a sword","combat":{"strike":1,"parry":1}},{"level":4,"applies_when":"with a sword","combat":{"strike":1,"parry":1}},{"level":8,"applies_when":"with a sword","combat":{"strike":1,"parry":1}},{"level":1,"note":"Large and small swords."}]', NULL, 'Beyond the Supernatural (1st edition) p.41'
    UNION ALL SELECT 'W.P. Targeting', NULL, NULL, '[{"level":1,"note":"Thrown knives, throwing axes, thrown spears and forks, slings, and short, long and cross bows. The bonus counts only for those weapons thrown or fired. Effective range +20 ft per level of experience (+10 ft for knives, darts and throwing axes)."},{"level":2,"applies_when":"with a thrown weapon, sling or bow","combat":{"strike":1}},{"level":4,"applies_when":"with a thrown weapon, sling or bow","combat":{"strike":1}},{"level":7,"applies_when":"with a thrown weapon, sling or bow","combat":{"strike":1}},{"level":10,"applies_when":"with a thrown weapon, sling or bow","combat":{"strike":1}},{"level":13,"applies_when":"with a thrown weapon, sling or bow","combat":{"strike":1}}]', 'Described on p.41 but missing from the skill list on p.31. Bows included, no strike bonus at level 1.', 'Beyond the Supernatural (1st edition) p.41'
    UNION ALL SELECT 'W.P. Staff', 0, NULL, NULL, 'Listed on p.31 but not described; W.P. Blunt (p.41) names the staff among its weapons.', 'Beyond the Supernatural (1st edition) p.31'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.level_bonuses, v.note, v.source_book
  FROM (
    SELECT 'W.P. Rifles' AS name, NULL AS base, NULL AS per_level, '[{"level":1,"applies_when":"firing a burst","combat":{"strike":1}},{"level":1,"applies_when":"taking an aimed shot","combat":{"strike":3}},{"level":4,"applies_when":"with a rifle","combat":{"strike":1}},{"level":7,"applies_when":"with a rifle","combat":{"strike":1}},{"level":10,"applies_when":"with a rifle","combat":{"strike":1}},{"level":13,"applies_when":"with a rifle","combat":{"strike":1}},{"level":1,"note":"Hand to Hand combat bonuses to strike do NOT apply to modern weapons."}]' AS level_bonuses, 'Printed as W.P. Rifle; automatic rifles are a separate W.P. here. The aimed, burst and wild form every modern W.P. shares.' AS note, 'Beyond the Supernatural (1st edition) p.41' AS source_book
    UNION ALL SELECT 'W.P. Submachine-Gun', NULL, NULL, '[{"level":1,"applies_when":"firing a burst","combat":{"strike":1}},{"level":1,"applies_when":"taking an aimed shot","combat":{"strike":3}},{"level":4,"applies_when":"with a sub-machinegun","combat":{"strike":1}},{"level":7,"applies_when":"with a sub-machinegun","combat":{"strike":1}},{"level":10,"applies_when":"with a sub-machinegun","combat":{"strike":1}},{"level":13,"applies_when":"with a sub-machinegun","combat":{"strike":1}},{"level":1,"note":"Sub-machineguns. Hand to Hand combat bonuses to strike do NOT apply to modern weapons."}]', 'Printed as W.P. Sub-Machinegun. The aimed, burst and wild form every modern W.P. shares here.', 'Beyond the Supernatural (1st edition) p.41'
  ) v JOIN skills s ON s.name = v.name;

UPDATE skill_system_bases SET note = 'Taken as a Stage Magic skill the base is 25% (p.39).'
 WHERE skill_name = 'Concealment' AND system = 'beyond-the-supernatural' AND note IS NULL;
UPDATE skill_system_bases SET note = 'Taken as a Stage Magic skill the base is 35% (p.39).'
 WHERE skill_name = 'Detect Concealment' AND system = 'beyond-the-supernatural' AND note IS NULL;
UPDATE skill_system_bases SET note = 'Taken as a Stage Magic skill the base is 35% (p.39).'
 WHERE skill_name = 'Disguise' AND system = 'beyond-the-supernatural' AND note IS NULL;
UPDATE skill_system_bases SET note = 'Taken as a Stage Magic skill the base is 30% (p.39).'
 WHERE skill_name = 'Palming' AND system = 'beyond-the-supernatural' AND note IS NULL;
UPDATE skill_system_bases SET note = 'Taken as a Stage Magic skill the base is 37% (p.39).'
 WHERE skill_name = 'Pick Locks' AND system = 'beyond-the-supernatural' AND note IS NULL;
UPDATE skill_system_bases SET note = 'Taken as a Stage Magic skill the base is 40% (p.39).'
 WHERE skill_name = 'Pick Pockets' AND system = 'beyond-the-supernatural' AND note IS NULL;

-- Read the result back.
SELECT 'the 41 tagged skills carry beyond-the-supernatural' AS assertion,
       count(*) AS got, 41 AS want
  FROM skills
 WHERE instr(systems, '"beyond-the-supernatural"') > 0
   AND name IN (
   'Airplane', 'Anthropology', 'Archaeology', 'Astronomy', 'Astrophysics', 'Automobile',
   'Boat: Motor, Race & Hydrofoil', 'Boat: Sail Type', 'Chemistry',
   'Chemistry ' || char(8212) || ' Analytical', 'Chemistry: Pharmaceutical', 'Creative Writing',
   'Helicopter', 'History', 'Jet Aircraft', 'Juggling', 'Lore: Demons & Monsters',
   'Lore: Geomancy or Lines of Power', 'Lore: Religion', 'Military: Combat Helicopter',
   'Military: Jet Fighters', 'Motorcycles & Snowmobiles', 'Navigation: Stellar', 'Photography',
   'Psychology', 'Research', 'SCUBA', 'Sensory Equipment', 'Sleight of Hand', 'Truck',
   'W.P. Automatic Pistol', 'W.P. Automatic and Semi-automatic Rifles', 'W.P. Energy Pistol',
   'W.P. Energy Rifle', 'W.P. Heavy Military Weapons', 'W.P. Revolver', 'W.P. Rifles', 'W.P. Staff',
   'W.P. Submachine-Gun', 'W.P. Targeting', 'Weapon Systems'
  );
SELECT 'the 52 1st-edition rows of this script are in' AS assertion,
       count(*) AS got, 52 AS want
  FROM skill_system_bases
 WHERE system = 'beyond-the-supernatural'
   AND skill_name IN (
   'Swimming', 'Wrestling', 'Automobile', 'Truck', 'Airplane', 'Boat: Sail Type',
   'Boat: Motor, Race & Hydrofoil', 'Helicopter', 'Military: Combat Helicopter', 'Jet Aircraft',
   'Military: Jet Fighters', 'Navigation', 'Navigation: Stellar', 'Sensory Equipment',
   'Weapon Systems', 'Anthropology', 'Archaeology', 'Astronomy', 'Biology', 'Botany', 'Chemistry',
   'Chemistry ' || char(8212) || ' Analytical', 'Chemistry: Pharmaceutical', 'Mathematics: Basic',
   'Mathematics: Advanced', 'Psychology', 'Escape Artist', 'Sleight of Hand', 'Juggling', 'Art',
   'History', 'Lore: Demons & Monsters', 'Language: Other', 'Language: Ancient Greek',
   'Language: Aymara', 'Language: Chinese', 'Language: Mongolian', 'Language: Old Norse',
   'Language: Quechua', 'Language: Russian', 'Language: Spanish', 'Photography', 'Research',
   'Creative Writing', 'W.P. Blunt', 'W.P. Chain', 'W.P. Knife', 'W.P. Sword', 'W.P. Targeting',
   'W.P. Staff', 'W.P. Rifles', 'W.P. Submachine-Gun'
  );
SELECT 'six Espionage rows note their Stage Magic base' AS assertion, count(*) AS got, 6 AS want
  FROM skill_system_bases
 WHERE system = 'beyond-the-supernatural' AND instr(note, 'Stage Magic skill the base is') > 0
   AND skill_name <> 'Escape Artist';
SELECT 'spot values: Automobile 76/4, Biology 40/5, Weapon Systems 50/2, Art 40/4' AS assertion,
       count(*) AS got, 4 AS want
  FROM skill_system_bases
 WHERE system = 'beyond-the-supernatural'
   AND ((skill_name = 'Automobile' AND base = 76 AND per_level = 4)
     OR (skill_name = 'Biology' AND base = 40 AND per_level = 5)
     OR (skill_name = 'Weapon Systems' AND base = 50 AND per_level = 2)
     OR (skill_name = 'Art' AND base = 40 AND per_level = 4));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~775-beyond-the-supernatural-skills-37-42.sql');
