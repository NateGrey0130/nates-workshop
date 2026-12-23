-- Revised Ninjas & Superspies: tag the held skills its skill list reuses with
-- ninjas-and-superspies, so a character of this game can pick them (p.36-46).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~772-ninjas-and-superspies-skill-tags.sql
--
-- The book's list prints 153 skills. 117 are held, under the names the survey's
-- *False gaps* table resolves (Electronic Counter-Measures as Electronic
-- Countermeasures, Offensive Driving as Combat Driving, Philosophies as
-- Philosophy, and so on). In production on 2026-12-23, 43 of them had systems
-- NULL, which already reaches every game and is left NULL; 13 were tagged by
-- Mystic China (~707); the other 61 had an array without this game and are
-- below.
--
-- A SEPARATE FILE sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which
-- sets systems on a clean build, so a rebuild does not undo the tag. The tag
-- is appended to whatever array the row holds, so every other game's tag
-- stays. No base, category or figure is changed: this game's own percentages
-- are in skill_system_bases (~705).
--
-- Guarded: only a non-NULL array lacking the tag is touched. A re-run is a
-- no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'ninjas-and-superspies')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"ninjas-and-superspies"') = 0
   AND name IN (
   'Aircraft Mechanics', 'Airplane', 'Astrophysics', 'Automobile', 'Automotive Mechanics',
   'Basic Electronics', 'Basic Mechanics', 'Boat: Motor, Race & Hydrofoil', 'Boat: Sail Type',
   'Boat: Submersibles', 'Bonsai', 'Chemistry', 'Chemistry ' || char(8212) || ' Analytical',
   'Combat Driving', 'Computer Operation', 'Computer Programming', 'Computer Repair',
   'Creative Writing', 'Demolitions', 'Demolitions Disposal', 'Electrical Engineer',
   'Electronic Countermeasures', 'Fencing', 'Floral Arrangement (Ikebana)', 'Forensics',
   'Gardening', 'Helicopter', 'Imitate Voices & Sounds', 'Impersonation', 'Jet Aircraft',
   'Laser Communications', 'Locksmith', 'Mechanical Engineer', 'Military: Combat Helicopter',
   'Military: Jet Fighters', 'Military: Tanks & APCs', 'Motorcycles & Snowmobiles',
   'Optic Systems', 'Paramedic', 'Pathology', 'Philosophy', 'Photography', 'Poetry (Haiku)',
   'Radar/Sonar Operations', 'Radio: Basic', 'Radio: Satellite Relay', 'Radio: Scramblers',
   'SCUBA', 'Safe-Cracking', 'Sensory Equipment', 'Sewing', 'Spelunking', 'T.V./Video',
   'Tracked & Construction Vehicles', 'Truck', 'W.P. Grenade Launcher', 'W.P. Handguns',
   'W.P. Military Flamethrowers', 'W.P. Rifles', 'W.P. Submachine-Gun', 'Weapon Systems');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the 61 skills carry ninjas-and-superspies once' AS assertion, count(*) AS got, 61 AS want
  FROM skills
 WHERE (length(systems) - length(replace(systems, '"ninjas-and-superspies"', ''))) = length('"ninjas-and-superspies"')
   AND name IN (
   'Aircraft Mechanics', 'Airplane', 'Astrophysics', 'Automobile', 'Automotive Mechanics',
   'Basic Electronics', 'Basic Mechanics', 'Boat: Motor, Race & Hydrofoil', 'Boat: Sail Type',
   'Boat: Submersibles', 'Bonsai', 'Chemistry', 'Chemistry ' || char(8212) || ' Analytical',
   'Combat Driving', 'Computer Operation', 'Computer Programming', 'Computer Repair',
   'Creative Writing', 'Demolitions', 'Demolitions Disposal', 'Electrical Engineer',
   'Electronic Countermeasures', 'Fencing', 'Floral Arrangement (Ikebana)', 'Forensics',
   'Gardening', 'Helicopter', 'Imitate Voices & Sounds', 'Impersonation', 'Jet Aircraft',
   'Laser Communications', 'Locksmith', 'Mechanical Engineer', 'Military: Combat Helicopter',
   'Military: Jet Fighters', 'Military: Tanks & APCs', 'Motorcycles & Snowmobiles',
   'Optic Systems', 'Paramedic', 'Pathology', 'Philosophy', 'Photography', 'Poetry (Haiku)',
   'Radar/Sonar Operations', 'Radio: Basic', 'Radio: Satellite Relay', 'Radio: Scramblers',
   'SCUBA', 'Safe-Cracking', 'Sensory Equipment', 'Sewing', 'Spelunking', 'T.V./Video',
   'Tracked & Construction Vehicles', 'Truck', 'W.P. Grenade Launcher', 'W.P. Handguns',
   'W.P. Military Flamethrowers', 'W.P. Rifles', 'W.P. Submachine-Gun', 'Weapon Systems');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~772-ninjas-and-superspies-skill-tags.sql');
