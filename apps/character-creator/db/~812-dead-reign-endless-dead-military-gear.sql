-- Dead Reign Sourcebook 3: Endless Dead, abandoned-base and military-zombie gear (printed 59-62)
-- 24 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~812-dead-reign-endless-dead-military-gear.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Every figure read off the cache and checked against renders of printed 59-62.
-- Diffed against production 2026-12-23 (catalog-diff --remote and by-name reads):
-- none of the 24 is held where a dead-reign character reaches it (dead-reign,
-- heroes-unlimited, nightbane, both). Near, and different things:
-- - Claymore is a sword and Javelin a thrown spear.
-- - Plastic Explosive (HU, Nightbane) is by the 2 ounces; the C4 row is one fused charge.
-- - Mortar Shells (HU, Nightbane) store no damage and no caliber.
-- - Light Machinegun (HU, Nightbane) is the generic gun; the SAW has its own +1 to
--   strike and belt, and its damage is NULL because the page prints none.
-- - Rations and Food Ration Packs (HU) are a 12-meal case and a two-week pack.
-- Skipped as held for the same thing, production's figures standing:
-- - Same figures: Riot Gear (Riot Armor, A.R. 14, S.D.C. 180), Hard Armor Vest (12,
--   120), Ballistic Vest (Riot Jacket, 10, 60), Flak Jacket (Armor Vest, 10, 50),
--   Bayonet (1D6), Folding Pocket Knife (1D4), Hand Grenade (Explosive Grenade, 2D4x10).
-- - DIFFERING FIGURES, for a later ruling: Rifle Launched Grenade (p.61) prints a 15
--   foot radius, the held Rifle Launcher Grenades 20; Survival Knife (p.61) prints
--   1D6+1, the held Knife: Survival (HU) no damage and the rifts Survival Knife 1D6.
-- - No figures at stake: tear gas, smoke grenade, gas mask, field radio, nightvision
--   goggles, flamethrower, first-aid kit, climbing gear, grenade launcher on a rifle,
--   the guns and ammunition, and ordinary camping, clothing and hand tool lines.
-- Left out as a bare name with nothing printed about it: wristwatch, tarp and foam
-- mat, whistle, metal detecting wand, map. The laser pointer is as bare, and is a row
-- because a class of this book names it in its equipment with no gear row to cite.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('razor-wire', 'Razor Wire (150 ft/45 m)', 'dead-reign', 'gear', NULL, NULL, NULL, '4D6 S.D.C. to a zombie climbing over it', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Rolls of advanced barbed wire used to cordon off an area, 150 feet (45 m) to a find. Zombies can climb over it but take the damage in the attempt and may become entangled or lose a limb. No price printed.', 'Endless Dead p.59', NULL),
  ('c4-prepared-charge', 'C4 Prepared Charge', 'dead-reign', 'weapon', NULL, NULL, NULL, '3D6x10 to a 25 foot (7.6 m) radius', 0, 'Placed by hand; cannot be thrown', NULL, NULL, NULL, NULL, NULL, 0, 'A block of C4 with a time-delay fuse set for 1D4+2 melee rounds. Affects everything within a 25 foot (7.6 m) radius. No price printed.', 'Endless Dead p.59, 62', NULL),
  ('breaching-charge', 'Breaching Charge', 'dead-reign', 'weapon', NULL, NULL, NULL, '5D6 to a 3 foot (0.9 m) radius', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A small, precise explosive charge for penetrating walls and blowing doors off their hinges. No price printed.', 'Endless Dead p.59', NULL),
  ('claymore-mine', 'Claymore Mine', 'dead-reign', 'weapon', NULL, NULL, NULL, '4D6 to everything in the cone', 0, '50 foot (15.2 m) cone in front of the mine', NULL, NULL, NULL, NULL, NULL, 0, 'An explosive charge behind strips of ball bearings, which it fires in one general direction. Must be set off manually with a firing wire. No price printed.', 'Endless Dead p.59-60, 62', NULL),
  ('ordnance-disposal-suit', 'Ordnance Disposal Suit', 'dead-reign', 'armor', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, 17, 280, NULL, 0, 'Ultra-heavy bomb disposal body armor. A.R. 17, S.D.C. 280; -20% movement penalty. No price printed.', 'Endless Dead p.60', NULL),
  ('squad-automatic-weapon', 'Squad Automatic Weapon (SAW)', 'dead-reign', 'weapon', NULL, NULL, NULL, NULL, 0, NULL, '500 round ammo belt', NULL, NULL, NULL, NULL, 0, 'A one-man light machine-gun that takes the same 5.56mm ammunition as the M-16 and M4. +1 to strike from its balance and design. The page prints no damage and counts it as a light machine-gun. Found with 1D4 belts. No price printed.', 'Endless Dead p.59-60', NULL),
  ('mk-19-automatic-grenade-launcher', 'Mk 19 Automatic Grenade Launcher', 'dead-reign', 'weapon', 70, NULL, NULL, '1D6x10 to a 10 foot (3 m) radius single blast; 2D4x10 to a 25 foot (7.6 m) radius for a burst of three grenades', 0, '4,000 feet (1,219 m)', '90 round belt', 'Single or burst of three', NULL, NULL, NULL, 0, 'In effect a machine-gun that fires rifle grenades. Weighs over 70 lbs (32 kg), so it is hard to carry around. No price printed.', 'Endless Dead p.60', NULL),
  ('javelin-antitank-weapon', 'Javelin Antitank Weapon', 'dead-reign', 'weapon', NULL, NULL, NULL, '2D6x10 to a 20 foot (6.1 m) blast radius', 0, '1,000 feet (305 m)', 'One missile at a time', NULL, NULL, NULL, NULL, 0, 'A shoulder-fired missile launcher made to take out armored vehicles. Found with three missiles. No price printed.', 'Endless Dead p.60', NULL),
  ('60mm-mortar-round', '60 mm Mortar Round', 'dead-reign', 'weapon', NULL, NULL, NULL, '2D4x10+20 to a 50 foot (15.2 m) blast radius', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'An explosive round that needs a mortar to launch it. No price printed.', 'Endless Dead p.62', NULL),
  ('60mm-mortar', '60 mm Mortar', 'dead-reign', 'weapon', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A man-portable mortar that fires smoke and explosive 60 mm rounds. Damage is by the round; the page prints no range. No price printed.', 'Endless Dead p.62', NULL),
  ('mre-ration-pack', 'MRE Ration Pack', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Meal Ready to Eat. One pack sustains one person for one or two days. No price printed.', 'Endless Dead p.59, 61', NULL),
  ('field-kitchen', 'Field Kitchen (military, small)', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A small military kitchen with a field stove, found with 1D4 sacks of rice or pasta, 2D4 sacks of potatoes, 2D6 cans of evaporated milk, and crackers, cereal and packaged sandwiches: about 50 individual meals. No price printed.', 'Endless Dead p.59', NULL),
  ('collapsible-riot-baton', 'Collapsible Riot Baton', 'dead-reign', 'weapon', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A collapsible baton or billy club for riot control. The page prints no damage. No price printed.', 'Endless Dead p.61', NULL),
  ('sidewinder-flashlight', 'Sidewinder Flashlight', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A pocket-sized military flashlight with an adjustable head (over 185 degrees of movement) and LEDs in white, red, blue and infrared, five intensities each, plus a strobe. Has a helmet mount; runs on AA batteries. No price printed.', 'Endless Dead p.61', NULL),
  ('emergency-blanket-metalized', 'Emergency Blanket (metalized)', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A waterproof, metalized blanket with a reflective surface for high visibility; reflects sun and heat. Opens to 4x7 feet (1.2 x 2.1 m). No price printed.', 'Endless Dead p.61', NULL),
  ('light-stick-12-hour', 'Light Stick (12 hour)', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A chemical light stick, also called a chemstick. Gives light for 12 hours. No price printed.', 'Endless Dead p.61', NULL),
  ('basic-trauma-management-kit', 'Basic Trauma Management Kit', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Several bandages, two elasticized bandages that stretch 6-8 inches, gauze, a tourniquet, and QuikClot combat powder or gauze. No price printed.', 'Endless Dead p.61', NULL),
  ('water-purification-tablets', 'Water Purification Tablets', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Tablets for making water safe to drink; 2D6 are found at a time. No price printed.', 'Endless Dead p.61', NULL),
  ('individual-water-purification-system', 'Individual Water Purification System/Hydration Pack', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A personal hydration pack that filters water. No price printed.', 'Endless Dead p.61', NULL),
  ('ballistic-hearing-protection', 'Ballistic Hearing Protection', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A pair of military grade earplugs. No price printed.', 'Endless Dead p.62', NULL),
  ('laser-pointer', 'Laser Pointer', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A hand-held laser pointer, found together with a whistle. No price printed.', 'Endless Dead p.62', NULL),
  ('military-field-backpack', 'Field Backpack (military, packed)', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Waterproof poncho, 1D6 candy bars, 4D6 hard candies, canteen or water bottle, 1D6 MREs, 1D4 MRE spoons, a can of soda or beer, 1D6 assault rifle magazines, one explosive hand grenade, flashlight, 1D4 light sticks (12 hour), pen and notebook, 1D4 disposable lighters, 15 feet (4.6 m) of sling rope, folding shovel, two pairs of socks, weapon cleaning kit, T-shirt, balaclava, gloves, whistle, and a can of soup or pack of cigarettes. No price printed.', 'Endless Dead p.62', NULL),
  ('medics-backpack', 'Medic''s Backpack (packed)', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A large medical pack: the contents of two first-aid kits, plus a stethoscope, blood pressure kit, tactical trauma kit, field surgical kit, over-the-counter pain relievers, antibiotics, 1D4+4 morphine auto-injectors and additional morphine, skin adhesives, surgical gloves, 1D4+1 QuikClot gauze bandages and powder, tourniquets, gauze, dressings and tape, chest and water seals, airway tubes, 4 IV starter kits, needles, two scalpels, thermometers, 100 wound closure strips, cable ties, 10 feet (3 m) of nylon cord, four 12 hour light sticks, 2 penlights, 2 signal panels and medical reference books. No price printed.', 'Endless Dead p.62', NULL),
  ('military-weapons-backpack', 'Weapons Backpack (military, packed)', 'dead-reign', 'gear', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, '1D4+4 loaded rifle magazines, 1D4 pistol magazines, a 9mm or .45 automatic pistol, a box of 72 rifle rounds, 1D6 flares, 1D4 smoke grenades, 1D4+1 hand grenades or C4 prepared charges, folding shovel, pocket knife, penlight, wire cutters, survival knife, 20 feet (6.1 m) of wire and 10 feet (3 m) of rope. No price printed.', 'Endless Dead p.62', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 24 gear rows are in' AS assertion, count(*) AS got, 24 AS want
  FROM gear WHERE slug IN ('razor-wire', 'c4-prepared-charge', 'breaching-charge', 'claymore-mine', 'ordnance-disposal-suit', 'squad-automatic-weapon', 'mk-19-automatic-grenade-launcher', 'javelin-antitank-weapon', '60mm-mortar-round', '60mm-mortar', 'mre-ration-pack', 'field-kitchen', 'collapsible-riot-baton', 'sidewinder-flashlight', 'emergency-blanket-metalized', 'light-stick-12-hour', 'basic-trauma-management-kit', 'water-purification-tablets', 'individual-water-purification-system', 'ballistic-hearing-protection', 'laser-pointer', 'military-field-backpack', 'medics-backpack', 'military-weapons-backpack') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~812-dead-reign-endless-dead-military-gear.sql');
