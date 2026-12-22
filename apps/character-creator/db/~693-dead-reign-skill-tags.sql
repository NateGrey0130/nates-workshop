-- Dead Reign: tag every held skill on its skill list with this game's system,
-- so a Dead Reign character can pick it (printed 192-195, names only).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~693-dead-reign-skill-tags.sql
--
-- Dead Reign (2008) prints its skill list, names by category, on p.192-195
-- (cache p193-p196, page_offset 1); p.189-191 are the skill rules and name no
-- skill the list does not. The list prints 215 distinct names (Sing, Forced
-- March, Find Contraband, Pick Locks, Pick Pockets, Prowl, Psychology, Barter
-- and Wilderness Survival under two categories each; No Hand to Hand Combat
-- Skill is not a skill). Diffed against production on 2026-12-21
-- (catalog-diff.mjs --remote --table skills): every name is held, 215 rows
-- in all. Thirteen the matcher missed are held under the names ~686 and ~691
-- resolved (Climb as Climbing, Swim as Swimming, S.C.U.B.A. as SCUBA, Imitate
-- Voice & Sounds, Safecracking as Safe-Cracking, Aircraft: Combat Helicopters
-- as Military: Combat Helicopter, APCs & Tanks as Military: Tanks & APCs,
-- Aircraft: Jet as Jet Aircraft, Airplanes: Propeller Types as Airplane, Boat:
-- Ships/Seamanship as Boat: Ships, Kayaking & Canoeing as Boat: Paddle
-- Types/Canoe/Kayak, Tracked Vehicles as Tracked & Construction Vehicles,
-- Herding as Herding Cattle), and Chemistry: Analytical under the catalog's
-- em-dash name, spliced as char(8212).
--
-- That day 156 of the rows had a systems array without dead-reign, 52 had
-- systems NULL (they already reach every game and are left NULL), and 7 were
-- this book's own rows from ~685, already tagged. No row from sys-01 or
-- sys-02 had tagged any of them.
--
-- A SEPARATE FILE sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which
-- sets systems on a clean build, so this tag is not undone by a rebuild. The
-- tag is appended to whatever array the row holds, so every other game's tag
-- stays. No base, category or figure is changed: this game's own bases are in
-- skill_system_bases (~686, ~691).
--
-- Guarded: only a non-NULL array lacking "dead-reign" is touched. A re-run is
-- a no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'dead-reign')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"dead-reign"') = 0
   AND name IN (
   'Acrobatics', 'Aerobic Athletics', 'Aircraft Mechanics', 'Airplane',
   'Animal Husbandry', 'Anthropology', 'Appraise Goods', 'Archaeology',
   'Art', 'Artificial Intelligence', 'Astronomy & Navigation', 'Astrophysics',
   'Athletics (general)', 'Automobile', 'Automotive Mechanics', 'Barter',
   'Basic Electronics', 'Basic Mechanics', 'Bicycling', 'Biology',
   'Boat Building', 'Boat: Motor, Race & Hydrofoil', 'Boat: Paddle Types/Canoe/Kayak', 'Boat: Sail Type',
   'Boat: Ships', 'Body Building & Weight Lifting', 'Botany', 'Boxing',
   'Breed Dogs', 'Brewing', 'Brewing: Medicinal', 'Business & Finance',
   'Camouflage', 'Cardsharp', 'Carpentry', 'Chemistry',
   'Chemistry ' || char(8212) || ' Analytical', 'Chemistry: Pharmaceutical', 'Climbing', 'Combat Driving',
   'Computer Hacking', 'Computer Operation', 'Computer Programming', 'Computer Repair',
   'Concealment', 'Cook', 'Creative Writing', 'Crime Scene Investigation',
   'Cryptography', 'Dance', 'Demolitions', 'Demolitions Disposal',
   'Demolitions: Underwater', 'Detect Ambush', 'Detect Concealment', 'Disguise',
   'Dowsing', 'Electrical Engineer', 'Electricity Generation', 'Electronic Countermeasures',
   'Escape Artist', 'Excavation', 'Fasting', 'Fencing',
   'Field Armorer', 'Find Contraband', 'Firefighting', 'First Aid',
   'Fishing', 'Forced March', 'Forensics', 'Forgery',
   'Gambling (Dirty Tricks)', 'Gambling (Standard)', 'Gardening', 'Gemology',
   'General Repair & Maintenance', 'Genetics', 'Gymnastics', 'Hand to Hand: Assassin',
   'Hand to Hand: Basic', 'Hand to Hand: Commando', 'Hand to Hand: Expert', 'Hand to Hand: Martial Arts',
   'Helicopter', 'Herding Cattle', 'History', 'Holistic Medicine',
   'Horsemanship: Cowboy', 'Horsemanship: Exotic Animals', 'Horsemanship: General', 'Housekeeping',
   'Hunting', 'I.D. Undercover Agent', 'Identify Plants & Fruit', 'Imitate Voices & Sounds',
   'Impersonation', 'Intelligence', 'Interrogation', 'Jet Aircraft',
   'Juggling', 'Jury-Rig', 'Kick Boxing', 'Land Navigation',
   'Language: Native Tongue', 'Language: Other', 'Laser Communications', 'Law',
   'Leather Working', 'Literacy: Native Language', 'Literacy: Other', 'Locksmith',
   'Masonry', 'Mathematics: Advanced', 'Mathematics: Basic', 'Mechanical Engineer',
   'Medical Doctor', 'Meditation', 'Military Etiquette', 'Military: Combat Helicopter',
   'Military: Jet Fighters', 'Military: Tanks & APCs', 'Mining', 'Motorcycles & Snowmobiles',
   'Munitions Expert', 'NBC Warfare', 'Navigation', 'Optic Systems',
   'Outdoorsmanship', 'Palming', 'Paramedic', 'Parapsychology',
   'Pathology', 'Performance', 'Philosophy', 'Photography',
   'Physical Labor', 'Pick Locks', 'Pick Pockets', 'Play Musical Instrument',
   'Preserve Food', 'Prospecting', 'Prowl', 'Psychology',
   'Public Speaking', 'Radio: Basic', 'Recognize Weapon Quality', 'Recycle',
   'Recycling', 'Research', 'Roadwise', 'Robot Electronics',
   'Robot Mechanics', 'Rope Works', 'Running', 'SCUBA',
   'Safe-Cracking', 'Salvage', 'Seduction', 'Sensory Equipment',
   'Sewing', 'Sign Language', 'Sing', 'Skateboard',
   'Skin & Prepare Animal Hides', 'Sniper', 'Spelunking', 'Streetwise',
   'Surveillance', 'Swimming', 'T.V./Video', 'Tailing',
   'Technical Writing', 'Toxicology', 'Track & Trap Animals', 'Tracked & Construction Vehicles',
   'Tracking (people)', 'Trap/Mine Detection', 'Truck', 'Undercover Ops',
   'Vehicle Armorer', 'Ventriloquism', 'Veterinary Science', 'W.P. Archery',
   'W.P. Axe', 'W.P. Blunt', 'W.P. Chain', 'W.P. Forked',
   'W.P. Grappling Hook', 'W.P. Handguns', 'W.P. Heavy Military Weapons', 'W.P. Knife',
   'W.P. Military Flamethrowers', 'W.P. Paired Weapons', 'W.P. Pole Arm', 'W.P. Quick Draw',
   'W.P. Rifles', 'W.P. Shield', 'W.P. Shotgun', 'W.P. Slingshot',
   'W.P. Spear', 'W.P. Staff', 'W.P. Submachine-Gun', 'W.P. Sword',
   'W.P. Targeting', 'W.P. Trick Shooting', 'W.P. Whip', 'Wardrobe & Grooming',
   'Water Scooters', 'Water Skiing & Surfing', 'Weapons Engineer', 'Whittling & Sculpting',
   'Wilderness Survival', 'Wrestling', 'Zoology'
  );

-- Read the result back.
SELECT 'no held Dead Reign skill with a systems array lacks dead-reign' AS assertion,
       count(*) AS got, 0 AS want
  FROM skills
 WHERE systems IS NOT NULL AND instr(systems, '"dead-reign"') = 0
   AND name IN (
   'Acrobatics', 'Aerobic Athletics', 'Aircraft Mechanics', 'Airplane',
   'Animal Husbandry', 'Anthropology', 'Appraise Goods', 'Archaeology',
   'Art', 'Artificial Intelligence', 'Astronomy & Navigation', 'Astrophysics',
   'Athletics (general)', 'Automobile', 'Automotive Mechanics', 'Barter',
   'Basic Electronics', 'Basic Mechanics', 'Bicycling', 'Biology',
   'Boat Building', 'Boat: Motor, Race & Hydrofoil', 'Boat: Paddle Types/Canoe/Kayak', 'Boat: Sail Type',
   'Boat: Ships', 'Body Building & Weight Lifting', 'Botany', 'Boxing',
   'Breed Dogs', 'Brewing', 'Brewing: Medicinal', 'Business & Finance',
   'Camouflage', 'Cardsharp', 'Carpentry', 'Chemistry',
   'Chemistry ' || char(8212) || ' Analytical', 'Chemistry: Pharmaceutical', 'Climbing', 'Combat Driving',
   'Computer Hacking', 'Computer Operation', 'Computer Programming', 'Computer Repair',
   'Concealment', 'Cook', 'Creative Writing', 'Crime Scene Investigation',
   'Cryptography', 'Dance', 'Demolitions', 'Demolitions Disposal',
   'Demolitions: Underwater', 'Detect Ambush', 'Detect Concealment', 'Disguise',
   'Dowsing', 'Electrical Engineer', 'Electricity Generation', 'Electronic Countermeasures',
   'Escape Artist', 'Excavation', 'Fasting', 'Fencing',
   'Field Armorer', 'Find Contraband', 'Firefighting', 'First Aid',
   'Fishing', 'Forced March', 'Forensics', 'Forgery',
   'Gambling (Dirty Tricks)', 'Gambling (Standard)', 'Gardening', 'Gemology',
   'General Repair & Maintenance', 'Genetics', 'Gymnastics', 'Hand to Hand: Assassin',
   'Hand to Hand: Basic', 'Hand to Hand: Commando', 'Hand to Hand: Expert', 'Hand to Hand: Martial Arts',
   'Helicopter', 'Herding Cattle', 'History', 'Holistic Medicine',
   'Horsemanship: Cowboy', 'Horsemanship: Exotic Animals', 'Horsemanship: General', 'Housekeeping',
   'Hunting', 'I.D. Undercover Agent', 'Identify Plants & Fruit', 'Imitate Voices & Sounds',
   'Impersonation', 'Intelligence', 'Interrogation', 'Jet Aircraft',
   'Juggling', 'Jury-Rig', 'Kick Boxing', 'Land Navigation',
   'Language: Native Tongue', 'Language: Other', 'Laser Communications', 'Law',
   'Leather Working', 'Literacy: Native Language', 'Literacy: Other', 'Locksmith',
   'Masonry', 'Mathematics: Advanced', 'Mathematics: Basic', 'Mechanical Engineer',
   'Medical Doctor', 'Meditation', 'Military Etiquette', 'Military: Combat Helicopter',
   'Military: Jet Fighters', 'Military: Tanks & APCs', 'Mining', 'Motorcycles & Snowmobiles',
   'Munitions Expert', 'NBC Warfare', 'Navigation', 'Optic Systems',
   'Outdoorsmanship', 'Palming', 'Paramedic', 'Parapsychology',
   'Pathology', 'Performance', 'Philosophy', 'Photography',
   'Physical Labor', 'Pick Locks', 'Pick Pockets', 'Play Musical Instrument',
   'Preserve Food', 'Prospecting', 'Prowl', 'Psychology',
   'Public Speaking', 'Radio: Basic', 'Recognize Weapon Quality', 'Recycle',
   'Recycling', 'Research', 'Roadwise', 'Robot Electronics',
   'Robot Mechanics', 'Rope Works', 'Running', 'SCUBA',
   'Safe-Cracking', 'Salvage', 'Seduction', 'Sensory Equipment',
   'Sewing', 'Sign Language', 'Sing', 'Skateboard',
   'Skin & Prepare Animal Hides', 'Sniper', 'Spelunking', 'Streetwise',
   'Surveillance', 'Swimming', 'T.V./Video', 'Tailing',
   'Technical Writing', 'Toxicology', 'Track & Trap Animals', 'Tracked & Construction Vehicles',
   'Tracking (people)', 'Trap/Mine Detection', 'Truck', 'Undercover Ops',
   'Vehicle Armorer', 'Ventriloquism', 'Veterinary Science', 'W.P. Archery',
   'W.P. Axe', 'W.P. Blunt', 'W.P. Chain', 'W.P. Forked',
   'W.P. Grappling Hook', 'W.P. Handguns', 'W.P. Heavy Military Weapons', 'W.P. Knife',
   'W.P. Military Flamethrowers', 'W.P. Paired Weapons', 'W.P. Pole Arm', 'W.P. Quick Draw',
   'W.P. Rifles', 'W.P. Shield', 'W.P. Shotgun', 'W.P. Slingshot',
   'W.P. Spear', 'W.P. Staff', 'W.P. Submachine-Gun', 'W.P. Sword',
   'W.P. Targeting', 'W.P. Trick Shooting', 'W.P. Whip', 'Wardrobe & Grooming',
   'Water Scooters', 'Water Skiing & Surfing', 'Weapons Engineer', 'Whittling & Sculpting',
   'Wilderness Survival', 'Wrestling', 'Zoology'
  );

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~693-dead-reign-skill-tags.sql');
