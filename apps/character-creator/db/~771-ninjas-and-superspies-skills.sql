-- Revised Ninjas & Superspies: the 33 skills no game held (p.36-46)
-- 33 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~771-ninjas-and-superspies-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Revised Ninjas & Superspies (1990, slug ninjas-and-superspies) lists its
-- skills on p.36 and describes them on p.37-46 (cache p037-p047, page_offset 1).
-- Every figure below was read off a 130 dpi render, folios confirmed, and agrees
-- with the text layer.
--
-- The 36 names the survey's diff left as gaps were diffed again against
-- production on 2026-12-23 (catalog-diff.mjs --remote --table skills): 34
-- missing, 2 matched. Three of the 36 are not written here:
--   W.P. Large Sword and W.P. Short Sword: held since ~706 (Mystic China
--     p.13), with the same level schedule this book prints on p.46, and already
--     tagged for this game.
--   Military Intelligence (p.42, 42% +4%): held as Intelligence. Heroes
--     Unlimited p.31 prints the same description under that name, and its
--     heroes-unlimited figure is the same 42% +4%. Its systems is NULL, so it
--     already reaches this game.
--
-- Categories are the catalog's: the book's Computer skills are filed Technical,
-- where Computer Operation is; its Cultural ones Wilderness or Physical; its
-- Military W.P.s with the other W.P.s. The military and modern W.P.s share one
-- printed schedule, +1 to strike at levels 1, 4, 7, 10 and 14 (p.43, p.46).
-- Fencing and Archery are listed on p.36 and described nowhere on p.37-46; both
-- are held (Fencing, W.P. Archery), so neither is written.
--
-- Each new row is tagged ["ninjas-and-superspies"] alone (Nate, 2026-12-20).

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Microwave Communications', 'Communications', 40, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.38', 'Operating microwave equipment, transmitters and receivers.', NULL, NULL),
  ('Telephone Networks', 'Communications', 40, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.38', 'Desktop wiring, phone taps, call tracing (three minutes of open line) and international switching.', NULL, NULL),
  ('Computer Networks', 'Technical', 55, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.38', 'Digging names, addresses, phone numbers, licence plates and the like out of national and international data networks. The book files it under Computer.', NULL, NULL),
  ('Supercomputers', 'Technical', 25, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.38', 'Working with nitrogen-cooled machines built for the most demanding problems. The book files it under Computer.', NULL, NULL),
  ('Desert Survival', 'Wilderness', 50, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.39', 'Finding water, enduring exposure and finding a path in the desert. The book files it under Cultural.', NULL, NULL),
  ('Mountaineering', 'Wilderness', 40, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.39', 'Specialized climbing gear and survival at high altitude, beyond what Climbing covers. The book files it under Cultural.', NULL, NULL),
  ('Sports', 'Physical', 30, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.39', 'One sport per selection. Also adds 2D4 S.D.C. Optional rule: the same sport taken twice gives professional status, a useful cover (golf and tennis travel widely). The book files it under Cultural.', '{"combat":{"roll":1}}', NULL),
  ('Circuit Board Micro-Electronics', 'Electrical', 55, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.39', 'Building microchip-based electronics: soldering, boards, wiring and power supplies.', NULL, NULL),
  ('Hojo-Jutsu', 'Espionage', 30, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.40', 'Japanese art of binding. A captive tied with it is at -15% on an escape skill roll.', NULL, NULL),
  ('Marxism-Leninism-Maoism', 'Espionage', 60, NULL, 6, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.40', 'Enough communist doctrine and literature to pass undetected under cover in a communist country.', NULL, NULL),
  ('Microfilm/Microfiche/Microdot Technology', 'Espionage', 40, NULL, 4, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.40', 'Making, storing and reading microsized text and pictures, with the cameras, developing gear and viewers; also making or detecting hidden microdots.', NULL, NULL),
  ('Helicopter Mechanics', 'Mechanical', 30, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.41', 'Helicopters only. Prints two percentages: diagnosis 30% +5% per level (stored as the base) and repair 20% +5% per level.', NULL, NULL),
  ('Jet Aircraft Mechanics', 'Mechanical', 30, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.41', 'All jets and scramjets. Prints two percentages: diagnosis 30% +5% per level (stored as the base) and repair 20% +5% per level.', NULL, NULL),
  ('Plastic Surgery', 'Medical', 60, NULL, 6, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.42', 'Surgically altering features, to correct a problem or give a whole new appearance.', NULL, NULL),
  ('Aircraft Armor & Weaponry', 'Military', 40, NULL, 4, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.42', 'Assembling, installing and repairing vehicle weapons and armor. Badly fitted work can cost the vehicle 1D6 of Speed Class.', NULL, NULL),
  ('Armorer', 'Military', 55, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.42', 'Maintaining, repairing, modifying and mounting most military weapons, from a sniper rifle''s sights to a rotary-mounted machinegun. The book equates it with Automobile Armor and Weaponry in Road Hogs.', NULL, NULL),
  ('Pilot Professional Race Car', 'Pilot', 60, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.44', 'Needed to drive a high-performance vehicle at any speed, and used for all its Control Rolls. Any vehicle of Speed Class 15 or greater counts as one.', NULL, NULL),
  ('Commercial Vehicles', 'Pilot', 40, NULL, 3, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.44', 'The book prints a percentage and no description.', NULL, NULL),
  ('Freight Hauler', 'Pilot', 40, NULL, 3, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.44', 'The book prints a percentage and no description. As a secondary skill: -3%.', NULL, NULL),
  ('Air-to-Air Combat', 'Pilot', 10, NULL, 2, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.44', 'Not rolled alone: the 10% +2% per level is a bonus added to the regular Pilot skill, for Aerial Combat Rolls only. Usable with more than one Pilot skill, and exempt from the 98% ceiling.', NULL, NULL),
  ('Instrument Rating', 'Pilot Related', 30, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.45', 'Steering, taking off or landing in total darkness on instrument readings alone.', NULL, NULL),
  ('Aerial Navigation', 'Pilot Related', 30, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.45', 'Fixing a position in the air, especially at night or over water.', NULL, NULL),
  ('Orbital and Interplanetary Navigation', 'Pilot Related', 35, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.45', 'Navigational computers and charts; can set an exact course to any point in the solar system.', NULL, NULL),
  ('RPG Design', 'Technical', 32, NULL, 4, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.45', 'Printed in its description as Role-Playing Game Design. Lets a character work on past exhaustion, for very long hours without food or sleep.', '{"attributes":{"PE":1}}', NULL),
  ('W.P. Artillery', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.43', 'Vehicle-sized cannons and howitzers, and vehicle-mounted missile weapons. Filed under Military in the book.', NULL, '[{"level":1,"applies_when":"with artillery","combat":{"strike":1}},{"level":4,"applies_when":"with artillery","combat":{"strike":1}},{"level":7,"applies_when":"with artillery","combat":{"strike":1}},{"level":10,"applies_when":"with artillery","combat":{"strike":1}},{"level":14,"applies_when":"with artillery","combat":{"strike":1}}]'),
  ('W.P. Assault Rifle', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.43', 'Automatic rifles. Filed under Military in the book.', NULL, '[{"level":1,"applies_when":"with an assault rifle","combat":{"strike":1}},{"level":4,"applies_when":"with an assault rifle","combat":{"strike":1}},{"level":7,"applies_when":"with an assault rifle","combat":{"strike":1}},{"level":10,"applies_when":"with an assault rifle","combat":{"strike":1}},{"level":14,"applies_when":"with an assault rifle","combat":{"strike":1}}]'),
  ('W.P. Grenade', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.43', 'Hand grenades and their fuses: delays of 5 or 3 seconds, adjustable ones, and some Soviet grenades with none at all. Filed under Military in the book.', NULL, '[{"level":1,"applies_when":"with a hand grenade","combat":{"strike":1}},{"level":4,"applies_when":"with a hand grenade","combat":{"strike":1}},{"level":7,"applies_when":"with a hand grenade","combat":{"strike":1}},{"level":10,"applies_when":"with a hand grenade","combat":{"strike":1}},{"level":14,"applies_when":"with a hand grenade","combat":{"strike":1}}]'),
  ('W.P. Infantry Missiles', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.43', 'Hand-held missiles, anti-tank missiles, rocket launchers and bazookas. Filed under Military in the book.', NULL, '[{"level":1,"applies_when":"with an infantry missile weapon","combat":{"strike":1}},{"level":4,"applies_when":"with an infantry missile weapon","combat":{"strike":1}},{"level":7,"applies_when":"with an infantry missile weapon","combat":{"strike":1}},{"level":10,"applies_when":"with an infantry missile weapon","combat":{"strike":1}},{"level":14,"applies_when":"with an infantry missile weapon","combat":{"strike":1}}]'),
  ('W.P. Mortar', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.43', 'Man-portable tube artillery. Filed under Military in the book.', NULL, '[{"level":1,"applies_when":"with a mortar","combat":{"strike":1}},{"level":4,"applies_when":"with a mortar","combat":{"strike":1}},{"level":7,"applies_when":"with a mortar","combat":{"strike":1}},{"level":10,"applies_when":"with a mortar","combat":{"strike":1}},{"level":14,"applies_when":"with a mortar","combat":{"strike":1}}]'),
  ('W.P. Vehicle Mounted Weapons', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.43', 'Vehicle-mounted grenade launchers and light, medium and heavy machineguns. Filed under Military in the book.', NULL, '[{"level":1,"applies_when":"with a vehicle-mounted weapon","combat":{"strike":1}},{"level":4,"applies_when":"with a vehicle-mounted weapon","combat":{"strike":1}},{"level":7,"applies_when":"with a vehicle-mounted weapon","combat":{"strike":1}},{"level":10,"applies_when":"with a vehicle-mounted weapon","combat":{"strike":1}},{"level":14,"applies_when":"with a vehicle-mounted weapon","combat":{"strike":1}}]'),
  ('W.P. Black Powder', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.46', 'Loading and firing antique muzzle-loaders: Revolutionary War, Napoleonic and Civil War rifles and pistols.', NULL, '[{"level":1,"applies_when":"with a black powder weapon","combat":{"strike":1}},{"level":4,"applies_when":"with a black powder weapon","combat":{"strike":1}},{"level":7,"applies_when":"with a black powder weapon","combat":{"strike":1}},{"level":10,"applies_when":"with a black powder weapon","combat":{"strike":1}},{"level":14,"applies_when":"with a black powder weapon","combat":{"strike":1}}]'),
  ('W.P. Machinegun', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.46', 'Machineguns firing rifle and assault rifle ammunition. Printed in its description as W.P. Full-Sized Machinegun.', NULL, '[{"level":1,"applies_when":"with a full-sized machinegun","combat":{"strike":1}},{"level":4,"applies_when":"with a full-sized machinegun","combat":{"strike":1}},{"level":7,"applies_when":"with a full-sized machinegun","combat":{"strike":1}},{"level":10,"applies_when":"with a full-sized machinegun","combat":{"strike":1}},{"level":14,"applies_when":"with a full-sized machinegun","combat":{"strike":1}}]'),
  ('W.P. Energy Weapons', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Ninjas & Superspies p.46', 'Experimental laser and accelerated particle pistols and rifles.', NULL, '[{"level":1,"applies_when":"with an energy weapon","combat":{"strike":1}},{"level":4,"applies_when":"with an energy weapon","combat":{"strike":1}},{"level":7,"applies_when":"with an energy weapon","combat":{"strike":1}},{"level":10,"applies_when":"with an energy weapon","combat":{"strike":1}},{"level":14,"applies_when":"with an energy weapon","combat":{"strike":1}}]');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 33 skills rows are in' AS assertion, count(*) AS got, 33 AS want
  FROM skills WHERE name IN ('Microwave Communications', 'Telephone Networks', 'Computer Networks', 'Supercomputers', 'Desert Survival', 'Mountaineering', 'Sports', 'Circuit Board Micro-Electronics', 'Hojo-Jutsu', 'Marxism-Leninism-Maoism', 'Microfilm/Microfiche/Microdot Technology', 'Helicopter Mechanics', 'Jet Aircraft Mechanics', 'Plastic Surgery', 'Aircraft Armor & Weaponry', 'Armorer', 'Pilot Professional Race Car', 'Commercial Vehicles', 'Freight Hauler', 'Air-to-Air Combat', 'Instrument Rating', 'Aerial Navigation', 'Orbital and Interplanetary Navigation', 'RPG Design', 'W.P. Artillery', 'W.P. Assault Rifle', 'W.P. Grenade', 'W.P. Infantry Missiles', 'W.P. Mortar', 'W.P. Vehicle Mounted Weapons', 'W.P. Black Powder', 'W.P. Machinegun', 'W.P. Energy Weapons') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~771-ninjas-and-superspies-skills.sql');
