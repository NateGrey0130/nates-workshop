-- Nightbane Survival Guide: tag the 39 held skills it reprints for Nightbane,
-- and record the four whose figures differ (printed 54-60).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~778-nightbane-survival-guide-skill-tags-and-bases.sql
--
-- The book (2009) prints 42 skills on p.54-60 (cache p055-p061, page_offset 1).
-- Three are new rows in ~777. The other 39 are held, and on 2026-12-23
-- (--remote) none was tagged nightbane. Each gets the tag; the held row's own
-- figures, category, note and citation are untouched (ruled by Nate
-- 2026-12-20).
--
-- Four differ from the held row and get this game's figure in
-- skill_system_bases:
--   Excavation     held 40% + 5%   printed 30% + 5%        p.58
--   Firefighting   held 30% + 5%   printed 40% + 5%        p.58
--   History        held 30% + 5%   printed 60%/40% + 4%    p.58
--   W.P. Shotgun   held +1 strike at 1, 3, 6, 10, 14
--                  printed +1 strike at 3, 6, 10, 14       p.60
-- A W.P. has no percentage, so its schedule is its base here, as W.P. Archery
-- already is for this game (F102). The schedule REPLACES the row's.
--
-- Find Contraband is printed 26% + 5% in the list on p.54 and 26% + 4% in its
-- description on p.57 (both read off renders). The held row has 26% + 4%, which
-- the description agrees with, so it gets no base row.
--
-- Boats: Paddle Types/Canoe/Kayak is this book's spelling of the held Boat:
-- Paddle Types/Canoe/Kayak (50% + 5%, the same); it resolves through
-- catalog_redirects, keyed on the held row's name, never an id.
--
-- A SEPARATE FILE, sorted after the generated ~777, because rows-sql.mjs writes
-- only INSERT OR IGNORE catalog rows. It sorts after
-- zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which sets systems on a clean build,
-- and after ~685, which adds Business & Finance.
--
-- Guarded: INSERT OR IGNORE on each table's key, and the tag only on a non-NULL
-- array lacking "nightbane". A re-run is a no-op.

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT 'Excavation', 'nightbane', 30, 5, NULL, 'Nightbane Survival Guide p.58'
 WHERE EXISTS (SELECT 1 FROM skills WHERE name = 'Excavation');
INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT 'Firefighting', 'nightbane', 40, 5, NULL, 'Nightbane Survival Guide p.58'
 WHERE EXISTS (SELECT 1 FROM skills WHERE name = 'Firefighting');
INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT 'History', 'nightbane', 60, 4, 'Printed 60%/40% +4%: world history in general / one chosen region or subject. Base carries the first number.', 'Nightbane Survival Guide p.58'
 WHERE EXISTS (SELECT 1 FROM skills WHERE name = 'History');

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, level_bonuses, note, source_book)
SELECT 'W.P. Shotgun', 'nightbane',
       '[{"level":1,"note":"Double-barrel shotguns, and police and military shotguns with ammo drums. No strike bonus until level 3."},{"level":3,"applies_when":"with a shotgun","combat":{"strike":1}},{"level":6,"applies_when":"with a shotgun","combat":{"strike":1}},{"level":10,"applies_when":"with a shotgun","combat":{"strike":1}},{"level":14,"applies_when":"with a shotgun","combat":{"strike":1}}]',
       'No strike bonus at level 1, where the Rifts row has one.',
       'Nightbane Survival Guide p.60'
 WHERE EXISTS (SELECT 1 FROM skills WHERE name = 'W.P. Shotgun');

INSERT OR IGNORE INTO catalog_redirects (catalog, from_key, to_id, reason)
SELECT 'skills', 'Boats: Paddle Types/Canoe/Kayak', id, 'rename' FROM skills WHERE name = 'Boat: Paddle Types/Canoe/Kayak';

UPDATE skills SET systems = json_insert(systems, '$[#]', 'nightbane')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"nightbane"') = 0
   AND name IN (
   'Aerobic Athletics', 'Barter', 'Begging',
   'Bicycling', 'Boat: Paddle Types/Canoe/Kayak', 'Business & Finance',
   'Camouflage', 'Combat Driving', 'Demolitions: Underwater',
   'Excavation', 'Field Armorer & Munitions Expert', 'Find Contraband',
   'Firefighting', 'Gardening', 'General Repair & Maintenance',
   'History', 'Housekeeping', 'I.D. Undercover Agent',
   'Jury-Rig', 'Kick Boxing', 'Law',
   'Lore: Magic', 'Mythology', 'Outdoorsmanship',
   'Philosophy', 'Physical Labor', 'Recognize Weapon Quality',
   'Roadwise', 'Rope Works', 'Safe-Cracking',
   'Salvage', 'Seduction', 'Tailing',
   'Tracked & Construction Vehicles', 'Undercover Ops', 'Vehicle Armorer',
   'W.P. Paired Weapons', 'W.P. Shotgun', 'Wardrobe & Grooming'
  );

-- Read the result back.
SELECT 'all 39 held skills reach Nightbane' AS assertion, count(*) AS got, 39 AS want
  FROM skills
 WHERE (systems IS NULL OR instr(systems, '"nightbane"') > 0)
   AND name IN (
   'Aerobic Athletics', 'Barter', 'Begging',
   'Bicycling', 'Boat: Paddle Types/Canoe/Kayak', 'Business & Finance',
   'Camouflage', 'Combat Driving', 'Demolitions: Underwater',
   'Excavation', 'Field Armorer & Munitions Expert', 'Find Contraband',
   'Firefighting', 'Gardening', 'General Repair & Maintenance',
   'History', 'Housekeeping', 'I.D. Undercover Agent',
   'Jury-Rig', 'Kick Boxing', 'Law',
   'Lore: Magic', 'Mythology', 'Outdoorsmanship',
   'Philosophy', 'Physical Labor', 'Recognize Weapon Quality',
   'Roadwise', 'Rope Works', 'Safe-Cracking',
   'Salvage', 'Seduction', 'Tailing',
   'Tracked & Construction Vehicles', 'Undercover Ops', 'Vehicle Armorer',
   'W.P. Paired Weapons', 'W.P. Shotgun', 'Wardrobe & Grooming'
  );
SELECT 'three percentages carry this book''s Nightbane base' AS assertion, count(*) AS got, 3 AS want
  FROM skill_system_bases
 WHERE system = 'nightbane' AND source_book = 'Nightbane Survival Guide p.58'
   AND ((skill_name = 'Excavation' AND base = 30 AND per_level = 5)
     OR (skill_name = 'Firefighting' AND base = 40 AND per_level = 5)
     OR (skill_name = 'History' AND base = 60 AND per_level = 4));
SELECT 'W.P. Shotgun has the Nightbane strike levels' AS assertion, count(*) AS got, 1 AS want
  FROM skill_system_bases
 WHERE skill_name = 'W.P. Shotgun' AND system = 'nightbane'
   AND (SELECT group_concat(json_extract(value, '$.level'), ',') FROM json_each(level_bonuses)
         WHERE json_extract(value, '$.combat.strike') = 1) = '3,6,10,14';
SELECT 'the Boats spelling resolves to the held Boat row' AS assertion, count(*) AS got, 1 AS want
  FROM catalog_redirects r JOIN skills s ON s.id = r.to_id
 WHERE r.catalog = 'skills' AND r.from_key = 'Boats: Paddle Types/Canoe/Kayak'
   AND s.name = 'Boat: Paddle Types/Canoe/Kayak';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~778-nightbane-survival-guide-skill-tags-and-bases.sql');
