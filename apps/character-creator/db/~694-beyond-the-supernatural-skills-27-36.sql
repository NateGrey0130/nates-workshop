-- Beyond the Supernatural (1st edition): tag the held skills described on
-- printed 32-36 with this game's system, and carry this game's own base and
-- per-level percentages where they differ from the held row.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- and adds rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~694-beyond-the-supernatural-skills-27-36.sql
--
-- The book is a two-up scan: printed F is cache p(floor(F/2)+1), even folios
-- on the left half. Printed 27-31 (cache p014-p016) are the Educational Level
-- table, the skill programs, the secondary list and the category list, read
-- for names and categories only. Printed 32-36 (cache p017-p019) describe 60
-- skills, Communications through Physical (Cryptography to Running; Running's
-- bonuses run on to p.37). Every percentage below was read off a 170 dpi
-- render of its page, and the four odd-looking ones (Cook 50+6, Dance 40+6,
-- Climbing 50+8, Prowl 46+8) again at 400 dpi.
--
-- Diffed against production on 2026-12-22 (catalog-diff.mjs --remote --table
-- skills --compare base,per_level): all 60 are held. Seven under other names:
-- Laser as Laser Communications, Surveillance Systems as Surveillance,
-- Tracking as Tracking (people), Pilot Tank as Military: Tanks & APCs,
-- Criminal Sciences & Forensics as Forensics, Body Building as Body Building
-- & Weight Lifting, Archery as W.P. Archery. Interrogation is the Espionage
-- row, not Interrogation Techniques. None of the survey's 8 true gaps is
-- described on these pages (they are on p.37 and later), so no skill row is
-- added here.
--
-- Part 1, systems. 25 of the 60 have a systems array without
-- beyond-the-supernatural; the other 35 have systems NULL, which already
-- reaches every game, and are left NULL. The tag is appended to whatever array
-- the row holds. A SEPARATE FILE sorted after
-- zzzzzzzzzzzzzzzz-tag-skill-systems.sql, so a rebuild does not undo it.
-- Guarded: only a non-NULL array lacking the tag is touched.
--
-- Part 2, skill_system_bases. 41 held skills print a base or per-level that
-- differs from the held row; each gets this game's figures (migration 061,
-- F83). The held rows are not edited: production wins on its own rows. The
-- figures equal to the held row get nothing (Radio: Satellite Relay, Sewing,
-- Escape Artist, Locksmith, Demolitions, Demolitions Disposal, Forensics).
-- Acrobatics and Gymnastics print several sub-skill percentages and no single
-- base, so they get no row. A skill printing two percentages keeps the first
-- as its base and names the second in its note. Hand to Hand: Expert and
-- Hand to Hand: Martial Arts each count as two skills here (pp.35-36): a row
-- carrying the held base 0 and a note says so; the pick cost itself is code
-- (sys-17). Production held no beyond-the-supernatural skill_system_bases row
-- that day.
--
-- Guarded: INSERT OR IGNORE on the (skill_name, system) key, each only where
-- the skill row exists. A re-run is a no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'beyond-the-supernatural')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"beyond-the-supernatural"') = 0
   AND name IN (
   'Aircraft Mechanics', 'Automotive Mechanics', 'Basic Electronics', 'Basic Mechanics',
   'Computer Operation', 'Computer Programming', 'Computer Repair', 'Demolitions',
   'Demolitions Disposal', 'Electrical Engineer', 'Fencing', 'Forensics',
   'Impersonation', 'Laser Communications', 'Locksmith', 'Mechanical Engineer',
   'Military: Tanks & APCs', 'Optic Systems', 'Paramedic', 'Pathology',
   'Radio: Basic', 'Radio: Satellite Relay', 'Radio: Scramblers', 'Sewing',
   'T.V./Video'
  );

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Cryptography' AS name, 30 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.32' AS source_book
    UNION ALL SELECT 'Laser Communications', 40, 5, 'Printed as Laser.', 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'Optic Systems', 50, 5, NULL, 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'Radio: Basic', 50, 5, NULL, 'Beyond the Supernatural (1st edition) p.32'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Radio: Scramblers' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.32' AS source_book
    UNION ALL SELECT 'Surveillance', 40, 5, 'Printed as Surveillance Systems.', 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'T.V./Video', 40, 5, 'Taken as two skills: professional quality and a one-time +10%.', 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'Computer Operation', 60, 5, NULL, 'Beyond the Supernatural (1st edition) p.32'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Computer Programming' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.32' AS source_book
    UNION ALL SELECT 'Cook', 50, 6, NULL, 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'Dance', 40, 6, NULL, 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'Fishing', 60, 5, NULL, 'Beyond the Supernatural (1st edition) p.32'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Sing' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.32' AS source_book
    UNION ALL SELECT 'Basic Electronics', 40, 5, NULL, 'Beyond the Supernatural (1st edition) p.32'
    UNION ALL SELECT 'Electrical Engineer', 45, 5, 'Bypass alarms at -25%, or +10% with Surveillance Systems.', 'Beyond the Supernatural (1st edition) p.33'
    UNION ALL SELECT 'Concealment', 20, 5, NULL, 'Beyond the Supernatural (1st edition) p.33'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Impersonation' AS name, 40 AS base, 4 AS per_level, '40% general personnel, 20% a specific individual.' AS note, 'Beyond the Supernatural (1st edition) p.33' AS source_book
    UNION ALL SELECT 'Interrogation', 40, 5, NULL, 'Beyond the Supernatural (1st edition) p.33'
    UNION ALL SELECT 'Land Navigation', 40, 4, NULL, 'Beyond the Supernatural (1st edition) p.33'
    UNION ALL SELECT 'Palming', 25, 5, NULL, 'Beyond the Supernatural (1st edition) p.33'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Detect Ambush' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.33' AS source_book
    UNION ALL SELECT 'Detect Concealment', 30, 5, NULL, 'Beyond the Supernatural (1st edition) p.33'
    UNION ALL SELECT 'Disguise', 40, 5, NULL, 'Beyond the Supernatural (1st edition) p.33'
    UNION ALL SELECT 'Forgery', 30, 5, NULL, 'Beyond the Supernatural (1st edition) p.33'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Intelligence' AS name, 42 AS base, 4 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.34' AS source_book
    UNION ALL SELECT 'Pick Locks', 35, 5, NULL, 'Beyond the Supernatural (1st edition) p.34'
    UNION ALL SELECT 'Pick Pockets', 30, 5, NULL, 'Beyond the Supernatural (1st edition) p.34'
    UNION ALL SELECT 'Tracking (people)', 30, 5, 'Printed as Tracking.', 'Beyond the Supernatural (1st edition) p.34'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Wilderness Survival' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.34' AS source_book
    UNION ALL SELECT 'Automotive Mechanics', 50, 3, NULL, 'Beyond the Supernatural (1st edition) p.34'
    UNION ALL SELECT 'Aircraft Mechanics', 45, 3, NULL, 'Beyond the Supernatural (1st edition) p.34'
    UNION ALL SELECT 'Basic Mechanics', 40, 4, NULL, 'Beyond the Supernatural (1st edition) p.34'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Computer Repair' AS name, 40 AS base, 5 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.34' AS source_book
    UNION ALL SELECT 'Mechanical Engineer', 45, 5, '+5% to Locksmith and Surveillance Systems.', 'Beyond the Supernatural (1st edition) p.34'
    UNION ALL SELECT 'Military: Tanks & APCs', 50, 4, 'Printed as Pilot Tank, a Military skill.', 'Beyond the Supernatural (1st edition) p.35'
    UNION ALL SELECT 'First Aid', 50, 5, NULL, 'Beyond the Supernatural (1st edition) p.35'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Paramedic' AS name, 50 AS base, 6 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.35' AS source_book
    UNION ALL SELECT 'Medical Doctor', 70, 3, '70% diagnose, 60% treat.', 'Beyond the Supernatural (1st edition) p.35'
    UNION ALL SELECT 'Pathology', 45, 5, NULL, 'Beyond the Supernatural (1st edition) p.35'
    UNION ALL SELECT 'Climbing', 50, 8, 'Rappelling 30% +5% per level.', 'Beyond the Supernatural (1st edition) p.36'
  ) v JOIN skills s ON s.name = v.name;

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT s.name, 'beyond-the-supernatural', v.base, v.per_level, v.note, v.source_book
  FROM (
    SELECT 'Prowl' AS name, 46 AS base, 8 AS per_level, NULL AS note, 'Beyond the Supernatural (1st edition) p.36' AS source_book
    UNION ALL SELECT 'Hand to Hand: Expert', 0, NULL, 'Counts as two skills.', 'Beyond the Supernatural (1st edition) p.35'
    UNION ALL SELECT 'Hand to Hand: Martial Arts', 0, NULL, 'Counts as two skills, except for the Military Specialist and when upgrading Hand to Hand.', 'Beyond the Supernatural (1st edition) p.36'
  ) v JOIN skills s ON s.name = v.name;

-- Read the result back.
SELECT 'the 25 tagged skills carry beyond-the-supernatural' AS assertion,
       count(*) AS got, 25 AS want
  FROM skills
 WHERE instr(systems, '"beyond-the-supernatural"') > 0
   AND name IN (
   'Aircraft Mechanics', 'Automotive Mechanics', 'Basic Electronics', 'Basic Mechanics',
   'Computer Operation', 'Computer Programming', 'Computer Repair', 'Demolitions',
   'Demolitions Disposal', 'Electrical Engineer', 'Fencing', 'Forensics',
   'Impersonation', 'Laser Communications', 'Locksmith', 'Mechanical Engineer',
   'Military: Tanks & APCs', 'Optic Systems', 'Paramedic', 'Pathology',
   'Radio: Basic', 'Radio: Satellite Relay', 'Radio: Scramblers', 'Sewing',
   'T.V./Video'
  );
SELECT 'every differing skill on printed 32-36 carries a 1st-edition row' AS assertion,
       count(*) AS got, 43 AS want
  FROM skill_system_bases
 WHERE system = 'beyond-the-supernatural'
   AND source_book IN ('Beyond the Supernatural (1st edition) p.32', 'Beyond the Supernatural (1st edition) p.33',
                       'Beyond the Supernatural (1st edition) p.34', 'Beyond the Supernatural (1st edition) p.35',
                       'Beyond the Supernatural (1st edition) p.36');
SELECT 'spot values: Cook 50/6, Automotive 50/3, Medical Doctor 70/3, Prowl 46/8' AS assertion,
       count(*) AS got, 4 AS want
  FROM skill_system_bases
 WHERE system = 'beyond-the-supernatural'
   AND ((skill_name = 'Cook' AND base = 50 AND per_level = 6)
     OR (skill_name = 'Automotive Mechanics' AND base = 50 AND per_level = 3)
     OR (skill_name = 'Medical Doctor' AND base = 70 AND per_level = 3)
     OR (skill_name = 'Prowl' AND base = 46 AND per_level = 8));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~694-beyond-the-supernatural-skills-27-36.sql');
