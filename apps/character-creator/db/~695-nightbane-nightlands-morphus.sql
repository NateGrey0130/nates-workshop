-- Nightbane World Book Two: Nightlands - the Mineral and Plant Life Morphus tables
-- (printed 141-142). 18 rows: 16 entries and one intro per table.
--
-- One-off data script, run once per environment. NOT a migration. Needs migration 068.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~695-nightbane-nightlands-morphus.sql
--
-- A --remote read on 2026-12-22 found no table named Mineral or Plant Life among
-- the 19 production holds (173 rows, all from the core book). Three nearest names
-- were read whole and are different entries: Alien Shape's Bark-like Skin
-- (1D4x10 S.D.C., H.F. 1D4), Crystalline (2D4x10, H.F. 2) and Thorns (4D6,
-- H.F. 1D4) sit on the core Alien Shape table with their own bands and values;
-- this book's Bark Skin, Crystalline Body and Thorn Skin print other numbers on
-- tables of their own. Every one of the 16 is a true gap.
--
-- Hand-written in the shape of zzzzzzzzzzzzz-nb-morphus-characteristics.sql;
-- this file's ~ sorts after it. Printed page = cache page - 1 (page_offset 1);
-- the folios 141 and 142 were confirmed off 150 dpi renders, which agreed with
-- the text layer on every figure. The layer's xlO is x10 and !D4 is 1D4.
--
-- HOW A CHARACTER REACHES THESE TABLES. The book names no core roll that leads
-- to either. Nate (2026-12-20): by G.M. choice, never rolled by default. So no
-- core row routes here; each intro row's route_rule says so, and nothing is
-- invented.
--
-- WHAT IS IN `bonuses`. As in the core script: only numbers the book applies
-- unconditionally. A fixed speed reduction ("reduce speed by 6 points") is a
-- negative Spd bonus (BOOK-INGEST-AUDIT F119 lets a bonus reduce); a halved
-- speed, a skill penalty, added damage, weight and resistances are described.
-- The Plant Life table's whole-table rule (fire double, cold half) is on its
-- intro row and repeated in each entry, since a pick shows its own row.

INSERT INTO morphus_characteristics
  (key, table_name, roll_low, roll_high, name, kind, routes, route_rule, bonuses, horror_factor, horror_factor_set, sub_choices, description, note, source, source_book, system)
VALUES
  ('Mineral: Mineral Table', 'Mineral', 0, 0, 'Mineral Table', 'intro', NULL, 'Reached by G.M. choice only: the book names no roll that leads to this table (Nate, 2026-12-20).', NULL, NULL, NULL, NULL, 'Roll or select one. A rare Morphus that looks made of stone, metal, crystal or other minerals, crudely shaped or finely sculpted; or only parts of the body are mineral, such as crystal formations, spikes, horns or stone and metal limbs.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Rough Metal Body', 'Mineral', 1, 20, 'Rough Metal Body', 'effect', NULL, NULL, '{"attributes": {"PS": 6, "PE": 6, "Spd": -6}, "pools": {"sdc": "4d6x10"}}', '1d4', NULL, NULL, 'A large, heavy-set, roughly human body of lumpy, half-melted metal or crude ore flecked with crystals. Weight +400 lbs (180 kg). Impervious to cold; takes double damage from fire.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Metal Statue', 'Mineral', 21, 35, 'Metal Statue', 'effect', NULL, NULL, '{"attributes": {"PS": 3, "PE": 3, "Spd": -4}, "pools": {"sdc": "3d6x10"}}', '1', NULL, NULL, 'A well-sculpted metal humanoid, not unattractive but plainly inhuman; unless a deformity mars it, it marks the Nightbane as a "Ken or Barbie". Of human size and shape, so clothing and a hood or hat can hide it. Weight +300 lbs (135 kg). Impervious to cold; takes double damage from fire.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Rough Stone Body', 'Mineral', 36, 50, 'Rough Stone Body', 'effect', NULL, NULL, '{"attributes": {"PS": 4, "PE": 4, "Spd": -4}, "pools": {"sdc": "3d6x10"}}', '1d4', NULL, NULL, 'Like Rough Metal Body, but built of roughly hewn stone blocks. Weight +300 lbs (135 kg). Fire and cold do half damage.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Living Statue', 'Mineral', 51, 65, 'Living Statue', 'effect', NULL, NULL, '{"attributes": {"PS": 2, "PE": 2, "Spd": -2}, "pools": {"sdc": "2d6x10"}}', '1', NULL, NULL, 'A finely detailed, otherwise normal-looking figure of crystal, marble, ebony or stone. Of human size and shape, so clothing and a hood or hat can hide it. Weight +200 lbs (90 kg). Fire and cold do half damage.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Part Inorganic', 'Mineral', 66, 75, 'Part Inorganic', 'effect', NULL, NULL, '{"attributes": {"PS": 2}, "pools": {"sdc": "4d6x2"}}', '1', NULL, NULL, 'Hands and arms, or chest and head, are stone, crystal or metal, rough or polished; or large patches of crystal, stone or metal seem to push through thin skin all over the body.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Part Inorganic with Weapons', 'Mineral', 76, 85, 'Part Inorganic with Weapons', 'effect', NULL, NULL, NULL, '1', NULL, NULL, 'Forearms and hands are stone, crystal or metal, a hand ending in a sword- or axe-like blade, or in long claws or knuckle spikes. +2D6 to damage. The hands take half damage from cold, heat and fire.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Horns, Spines or Spikes', 'Mineral', 86, 90, 'Horns, Spines or Spikes', 'effect', NULL, NULL, '{"pools": {"sdc": "5d6"}}', '1', NULL, NULL, 'Thick mineral spines or spikes along the spine, a crown of mineral horns or spikes, or 3D4 small spikes all over. +1D6 damage when used in combat.', NULL, 'import', 'Nightlands p.141', 'nightbane'),
  ('Mineral: Crystalline Body', 'Mineral', 91, 100, 'Crystalline Body', 'effect', NULL, NULL, '{"pools": {"sdc": "2d4x10"}}', '1', NULL, NULL, 'A body of sharp-edged crystal, not unattractive but very inhuman, that tears through clothing within hours. Lasers do half damage. Crystal claws add 1D6 to punch damage, but the stiff hands grip poorly: -10% on skills that use the hands.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Plant Life Table', 'Plant Life', 0, 0, 'Plant Life Table', 'intro', NULL, 'Reached by G.M. choice only: the book names no roll that leads to this table (Nate, 2026-12-20).', NULL, NULL, NULL, NULL, 'Roll or select one. Every result on this table takes double damage from fire and half damage from cold.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Humanoid Tree', 'Plant Life', 1, 20, 'Humanoid Tree', 'effect', NULL, NULL, '{"attributes": {"PS": 6}, "pools": {"sdc": "3d4x10"}}', '1d4', NULL, NULL, 'A walking tree: a trunk for a torso, leafy branches for arms (more branches if Unnatural Limbs adds limbs), a sunken leafy head and root-like legs that can sink into the ground; standing still, it passes for an oddly shaped tree. Heals 2D6 S.D.C./hit points every 24 hours. Speed is halved and skill performance reduced by 75%. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Cactus Skin', 'Plant Life', 21, 30, 'Cactus Skin', 'effect', NULL, NULL, '{"pools": {"sdc": "4d6x2"}}', '2', NULL, NULL, 'Green skin bristling with white cactus needles six inches (0.15 m) long. +1D4 to hand to hand damage; anyone grabbing or wrestling the character takes 2D6 damage per attack or grab. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Thorn Skin', 'Plant Life', 31, 40, 'Thorn Skin', 'effect', NULL, NULL, '{"pools": {"sdc": "5d6x3"}}', '3', NULL, NULL, 'Dark brown skin wound about with thorny brown vines. +1D6 to hand to hand damage; anyone grabbing or wrestling the character takes 3D6 damage per attack or grab. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Living Mannequin', 'Plant Life', 41, 60, 'Living Mannequin', 'effect', NULL, NULL, '{"pools": {"sdc": "2d4x10"}}', '1', NULL, NULL, 'Looks like a giant, unfinished puppet or mannequin of polished wood with the grain showing. +1D4 to hand to hand damage. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Tree Features', 'Plant Life', 61, 70, 'Tree Features', 'effect', NULL, NULL, '{"pools": {"sdc": "4d6"}}', '2', NULL, NULL, 'Vines, leaves or thin twigs for hair, long gnarled branch-like fingers and nose, fine green moss for body hair, and wrinkled grayish-green skin. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Flower Child', 'Plant Life', 71, 80, 'Flower Child', 'effect', NULL, NULL, '{"attributes": {"MA": "1d6", "PB": "3d4"}, "pools": {"sdc": "1d6"}}', NULL, NULL, NULL, 'Radiant and strangely alluring, with a light floral scent, long hair full of flowers and small bright flowers on the skin. Insects, even monstrous ones, will not attack the character; spiders, scorpions and other arachnids still will. The book prints no Horror Factor. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Bark Skin', 'Plant Life', 81, 90, 'Bark Skin', 'effect', NULL, NULL, '{"pools": {"sdc": "4d6x2"}}', '2', NULL, NULL, 'Hard skin that looks and feels like rough tree bark. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane'),
  ('Plant Life: Stink Weed', 'Plant Life', 91, 100, 'Stink Weed', 'effect', NULL, NULL, '{"pools": {"sdc": "3d6"}}', '1', NULL, NULL, 'Pale green skin covered in fine vines bearing 1D4x10 bulb-like clusters. Opening one (one melee attack) releases a sickly sweet stench within 10 feet (3 m): save vs non-lethal poison (16 or higher) or be -3 on initiative, -1 to strike, parry and dodge and -10% on skills; a successful save still means -1 on initiative and -5% on skills. Opening two doubles the range and the penalties. The smell follows the character for one minute per level, and a used cluster recovers in 24 hours; smashing or cutting one open has the same effect. Fire does double damage, cold half.', NULL, 'import', 'Nightlands p.142', 'nightbane');

-- Read the result back. This batch asserts its OWN rows and nothing else.
SELECT 'all 18 Nightlands Morphus rows are in, as nightbane' AS assertion, count(*) AS got, 18 AS want
  FROM morphus_characteristics WHERE system = 'nightbane' AND source_book LIKE 'Nightlands p.%';

SELECT 'two tables, one intro each' AS assertion, count(DISTINCT table_name) AS got, 2 AS want
  FROM morphus_characteristics WHERE source_book LIKE 'Nightlands p.%' AND kind = 'intro';

SELECT '16 effect entries' AS assertion, count(*) AS got, 16 AS want
  FROM morphus_characteristics WHERE source_book LIKE 'Nightlands p.%' AND kind = 'effect';

SELECT 'every table covers 1-100 exactly' AS assertion, count(*) AS got, 0 AS want
  FROM (SELECT table_name, sum(roll_high - roll_low + 1) AS span, min(roll_low) AS lo, max(roll_high) AS hi
          FROM morphus_characteristics WHERE source_book LIKE 'Nightlands p.%' AND kind <> 'intro'
         GROUP BY table_name)
 WHERE span <> 100 OR lo <> 1 OR hi <> 100;

SELECT 'no row routes anywhere' AS assertion, count(*) AS got, 0 AS want
  FROM morphus_characteristics WHERE source_book LIKE 'Nightlands p.%' AND routes IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~695-nightbane-nightlands-morphus.sql');
