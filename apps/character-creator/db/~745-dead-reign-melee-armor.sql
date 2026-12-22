-- Dead Reign (2008), melee weapons and body armor, printed 114-120 and 125: the lines production does not hold
-- 24 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~745-dead-reign-melee-armor.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Figures read off the cache and checked against renders of printed 114-117 and 125.
-- Printed 114 is the head of the same Blunt Weapons list and is included.
-- Skipped as held for the same thing (production wins on a value difference):
-- the rest of the melee list, both nightsticks, the hand and hatchet axes, the
-- sap glove (HU Slap Glove), Flak Vest (HU Armor Vest) and the other armor, the
-- cattle prod, chemical mace, entry tool and Kel-lite flashlights under Heroes
-- Unlimited and Nightbane; ball-peen and claw hammers, medium crowbar and
-- motorcycle helmet under dead-reign. The very long bo staff (damage misprinted
-- 2D46) is taken as the held Bo Staff, so that figure is not read.
-- Hammer, Maul is not HU's Maul, a one-handed 1D6 weapon.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('baseball-bat-composite', 'Baseball Bat, Composite Professional', 'dead-reign', 'weapon', NULL, 200, '$200-$800 (pre-Apocalypse price)', '2D4+2', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Blunt weapon, various types.', 'Dead Reign p.114', NULL),
  ('baseball-bat-aluminum', 'Baseball Bat, Aluminum', 'dead-reign', 'weapon', NULL, 25, '$25-$120 (pre-Apocalypse price)', '1D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Blunt weapon, various types.', 'Dead Reign p.114', NULL),
  ('baseball-bat-wood', 'Baseball Bat, Wood', 'dead-reign', 'weapon', NULL, 20, '$20-$120 (pre-Apocalypse price)', '1D8', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Blunt weapon, various types.', 'Dead Reign p.114', NULL),
  ('large-crowbar', 'Large Crowbar', 'dead-reign', 'weapon', NULL, 20, '$20-$30 (pre-Apocalypse price)', '2D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Pry bar about 3.5 ft (1 m) long. Breaks chains and forces doors; padding part of it gives an easier grip as a weapon.', 'Dead Reign p.114-115', NULL),
  ('hammer-maul', 'Hammer, Maul', 'dead-reign', 'weapon', NULL, 25, '$25-$40 (pre-Apocalypse price)', '2D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Oversized wood hammer on an axe handle. -1 to strike and parry.', 'Dead Reign p.115', NULL),
  ('sledge-hammer', 'Hammer, Sledge', 'dead-reign', 'weapon', NULL, 50, '$50-$100 (pre-Apocalypse price)', '2D6+2 medium; 3D6+3 large', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A strike counts as two melee attacks. Requires P.S. 20 or higher; -2 to strike and parry.', 'Dead Reign p.115', NULL),
  ('fire-axe', 'Fire Axe', 'dead-reign', 'weapon', NULL, 80, '$80-$100 (pre-Apocalypse price)', '2D6+2 axe; 1D8 pick', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Large firefighter axe, single blade with a pick end. 25% chance of getting stuck in a zombie.', 'Dead Reign p.115', NULL),
  ('box-cutter', 'Box Cutter', 'dead-reign', 'weapon', NULL, 1, '$1-$5 (pre-Apocalypse price)', '1D4', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Small utility blade, various types. Small knives are of little use against zombies.', 'Dead Reign p.115', NULL),
  ('kukri-knife', 'Knife, Kukri', 'dead-reign', 'weapon', NULL, 175, '$175-$300 (pre-Apocalypse price)', '1D6+1', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Heavy curved knife for chopping and slashing, 8-9 inch (0.2 m) blade.', 'Dead Reign p.115', NULL),
  ('rapier', 'Rapier', 'dead-reign', 'weapon', NULL, 200, '$200-$300 (pre-Apocalypse price)', '1D8', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Straight, long and thin sword. 01-50% chance of getting stuck in a zombie.', 'Dead Reign p.116', NULL),
  ('chainsaw', 'Chainsaw', 'dead-reign', 'weapon', NULL, 75, '$75-$130 (pre-Apocalypse price)', '3D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, '21 inch (0.6 m), 3 HP chainsaw. The noise attracts zombies.', 'Dead Reign p.116-117', NULL),
  ('tree-trimming-saw', 'Tree Trimming Saw', 'dead-reign', 'weapon', NULL, 40, '$40-$75 (pre-Apocalypse price)', '1D6', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Limb trimming chainsaw, less powerful than a standard chainsaw, with 6+ ft (1.8 m) of reach.', 'Dead Reign p.117', NULL),
  ('folding-shovel', 'Shovel, Folding', 'dead-reign', 'weapon', NULL, 15, '$15-$30 (pre-Apocalypse price)', '1D4', 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Camping tool usable as a weapon.', 'Dead Reign p.120', NULL),
  ('hard-leather-armor-dr', 'Hard Leather Armor', 'dead-reign', 'armor', NULL, 350, '$350-$600 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 11, 35, NULL, 0, 'Homemade full suit: reinforced hard leather chest armor with forearm, elbow and shoulder plates. Prowl/movement penalty -10%.', 'Dead Reign p.117', NULL),
  ('leather-studded-and-padded-armor', 'Leather Studded and Padded Armor', 'dead-reign', 'armor', NULL, 500, '$500-$700 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 12, 45, NULL, 0, 'Homemade full suit. Prowl/movement penalty -5%.', 'Dead Reign p.117', NULL),
  ('leather-and-modern-reinforced-armor', 'Leather and Modern Reinforced Armor', 'dead-reign', 'armor', NULL, 800, '$800-$1,000 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 13, 65, NULL, 0, 'Homemade full suit: leather with plastic, metal or ceramic plates at the forearms, elbows, shoulders and knees. Prowl/movement penalty -10%.', 'Dead Reign p.117', NULL),
  ('shark-bite-armor', 'Shark Bite Armor (modern chain mail)', 'dead-reign', 'armor', NULL, 1600, '$1,600-$3,000; rare (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 14, 60, NULL, 0, 'Modern equivalent of chain mail, full suit. Heavy: prowl/movement penalty -20%.', 'Dead Reign p.117', NULL),
  ('bicycling-helmet', 'Bicycling Helmet (padded)', 'dead-reign', 'armor', NULL, 30, '$30-$60 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 10, 15, NULL, 0, 'Common head protection. A.R. and S.D.C. are the helmet''s own.', 'Dead Reign p.117', NULL),
  ('bicycling-and-skateboard-pads', 'Bicycling and Skateboard Pads', 'dead-reign', 'armor', NULL, 10, '$10-$20 each (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 10, 10, NULL, 0, 'Elbow and knee pads. Price and S.D.C. are per pad.', 'Dead Reign p.117', NULL),
  ('ballistic-nylon-jacket', 'Ballistic Nylon Jacket', 'dead-reign', 'armor', NULL, 150, '$150-$300 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 9, 25, NULL, 0, 'Motorcycle jacket, best with hard armor inserts at the joints and spine. Lasts one spill, then is torn up.', 'Dead Reign p.125', NULL),
  ('leather-riding-suit-soft', 'Leather Riding Suit, Soft', 'dead-reign', 'armor', NULL, 250, '$250-$500 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 12, 25, NULL, 0, 'Motorcycle leathers, jacket and pants. Zombie bites and claws do 10% of their normal damage; punches, kicks and knockdown do none.', 'Dead Reign p.125', NULL),
  ('leather-riding-suit-padded', 'Leather Riding Suit, Padded', 'dead-reign', 'armor', NULL, 250, '$250-$500 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 12, 35, NULL, 0, 'Motorcycle leathers, jacket and pants. Zombie bites and claws do 10% of their normal damage; punches, kicks and knockdown do none.', 'Dead Reign p.125', NULL),
  ('leather-riding-suit-studded', 'Leather Riding Suit, Studded', 'dead-reign', 'armor', NULL, 350, '$350-$600 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 12, 45, NULL, 0, 'Motorcycle leathers, jacket and pants. Zombie bites and claws do 10% of their normal damage; punches, kicks and knockdown do none.', 'Dead Reign p.125', NULL),
  ('leather-riding-suit-reinforced', 'Leather Riding Suit, Reinforced', 'dead-reign', 'armor', NULL, 800, '$800-$1,000 (pre-Apocalypse price)', NULL, 0, NULL, NULL, NULL, 12, 65, NULL, 0, 'Motorcycle leathers, jacket and pants. Zombie bites and claws do 10% of their normal damage; punches, kicks and knockdown do none. Plastic, metal or ceramic plates at the forearms, elbows, shoulders and knees.', 'Dead Reign p.125', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 24 gear rows are in' AS assertion, count(*) AS got, 24 AS want
  FROM gear WHERE slug IN ('baseball-bat-composite', 'baseball-bat-aluminum', 'baseball-bat-wood', 'large-crowbar', 'hammer-maul', 'sledge-hammer', 'fire-axe', 'box-cutter', 'kukri-knife', 'rapier', 'chainsaw', 'tree-trimming-saw', 'folding-shovel', 'hard-leather-armor-dr', 'leather-studded-and-padded-armor', 'leather-and-modern-reinforced-armor', 'shark-bite-armor', 'bicycling-helmet', 'bicycling-and-skateboard-pads', 'ballistic-nylon-jacket', 'leather-riding-suit-soft', 'leather-riding-suit-padded', 'leather-riding-suit-studded', 'leather-riding-suit-reinforced') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~745-dead-reign-melee-armor.sql');
