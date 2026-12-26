-- Nightbane Survival Guide - the seven common Talents (printed 102-103).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local "apps/character-creator/db/~900-nightbane-survival-guide-talents-common.sql"
--
-- The New Nightbane Talents list on printed 101 names seven, and says the Elite
-- Talents follow separately, so every row here is tier 'common'. Production held
-- 31 Talents on 2026-12-25 and none of the seven. The nearest held names are
-- different powers: Shadow Shield, Shadow Slide, Shadow Blast and Shadow Storm
-- (against Shadow Pockets and Shadow Weapon), Darkwhip (against Shadow Weapon),
-- and Remove Facade and Reshape Facade (against Heal Facade).
--
-- Hand-written in the shape of ~622-dark-conversions-talents.sql, because
-- scripts/rows-sql.mjs does not write the talents table.
--
-- Printed page = cache page - 1 (page_offset 1). The cache scrambles the order
-- of both pages, so every figure was read off a render of printed 102 and 103
-- (folios confirmed at the page foot). Shadow Weapon starts on 102 and prints
-- its damage, limits and cost on 103.
--
-- COSTS: acquire_ppe is the permanent price, ppe the activation minimum, and
-- ppe_note the rest of the schedule. Severance prints a clean pair and carries
-- no note. Speed Darkling's Cost line says 15 P.P.E. "per melee" and then "for
-- the first minute"; it is stored as 15 for the first minute, the reading its
-- own 5 per additional minute needs.
-- FORM: Air Swim and Severance state no form, NULL. Heal Facade is 'facade'
-- because its Limitations line confines the healing to that form.
-- PREREQUISITE is NULL on all seven: none of these entries prints one. The
-- Morphus-trait prerequisites belong to the Elite Talents.
-- RANGE, DURATION AND SAVING THROW are short readings of the entry; NULL means
-- the book states none. Descriptions are written in our own words.

INSERT INTO talents
  (name, tier, acquire_ppe, ppe, ppe_note, min_character_level, form_required, prerequisite,
   source, source_book, system, range, duration, saving_throw, description, variant_note)
VALUES
  ('Air Swim', 'common', 7, 5, 'for the first minute; plus 2 per additional minute', NULL, NULL, NULL, 'import', 'Nightbane Survival Guide p.102', 'nightbane', 'Up to 15 feet (4.6 m) above the ground per level of experience', 'Per minute maintained', NULL, 'Lets the Nightbane move through open air as though swimming in water, at the character''s Swimming speed. A Nightbane with an aquatic Morphus takes no penalties for breathing air or drying out while the Talent is in use.', NULL),
  ('Fire Breather', 'common', 8, 10, '10 per melee round of use', NULL, 'morphus', NULL, 'import', 'Nightbane Survival Guide p.102', 'nightbane', '30 feet (9.1 m) plus 5 feet (1.5 m) per level of experience', 'One melee round', NULL, 'Breathes a jet of flame that does 5D6 damage to everything in its path out to full range, unless a wall, vehicle or other large object (a large Nightbane included) stops it. Usable once per melee round, as an extra melee attack. During that round the Nightbane is impervious to his own flames and to natural fire and heat, but takes full damage from magical fire and from the breath of other Nightbane.', NULL),
  ('Heal Facade', 'common', 10, 10, 'for the first melee round; plus 5 per additional melee round', NULL, 'facade', NULL, 'import', 'Nightbane Survival Guide p.102', 'nightbane', 'Self', 'One melee round per level of experience', NULL, 'Gives the Facade a share of the fast regeneration of the Morphus for a short time: the Facade recovers 1D6+4 S.D.C. or Hit Points per melee round. It heals the Facade only.', NULL),
  ('Severance', 'common', 15, 10, NULL, 4, NULL, NULL, 'import', 'Nightbane Survival Guide p.102', 'nightbane', 'Self only', 'One minute (4 melee rounds) per level of experience', NULL, 'Suppresses the Nightbane''s supernatural aura so that it reads as an ordinary human''s. Nightbane, psychics, mages and supernatural beings that sense or track such auras cannot detect him, including Hounds, Hunters, Great Hounds and Soul Trackers. While it lasts he cannot use any other Talent, and a Mystic or Sorcerer cannot cast magic; the sense of being cut off is unsettling, most of all for Mystics.', NULL),
  ('Shadow Pockets', 'common', 16, 8, '8 per object placed or retrieved', 5, 'both', NULL, 'import', 'Nightbane Survival Guide p.102', 'nightbane', NULL, 'Objects can stay in the pocket indefinitely', NULL, 'Opens a tiny pocket dimension for storing small objects: up to 5 pounds (2.25 kg) in all per level of experience, with no single object over 15 pounds (6.75 kg). Placing or retrieving an object takes one melee attack, and only the Nightbane who stored it can bring it back. Stored objects sit in limbo and are safe while he sleeps or is unconscious. If he is killed in Morphus form they appear where he last stood; if he is killed in Facade form they stay in the shadow dimension and are presumed lost.', NULL),
  ('Shadow Weapon', 'common', 15, 10, 'for the first melee round; plus 5 per additional melee round', 3, 'morphus', NULL, 'import', 'Nightbane Survival Guide p.102-103', 'nightbane', 'Hand-held; cannot be thrown', 'Per melee round maintained', NULL, 'Forms a melee weapon of dark energy that does 3D6 damage, plus 1D6 more at each of levels 6, 9, 12 and 15, and half again as much damage to Night Princes and Nightlords. It can look like any one-piece melee weapon, but not a bow or a modern weapon with moving parts; the look is chosen when the Talent is gained and never changes. A matching W.P. applies its bonuses, and the weapon can parry. It vanishes if it leaves the Nightbane''s hands.', NULL),
  ('Speed Darkling', 'common', 20, 15, 'for the first minute; plus 5 per additional minute', NULL, 'morphus', NULL, 'import', 'Nightbane Survival Guide p.103', 'nightbane', 'Self', 'One minute per level of experience', NULL, 'The Nightbane runs at his Spd attribute times 10 mph (16 km), so Spd 9 becomes 90 mph (144 km). While it lasts he has +1 attack per melee round, +1 on initiative and +4 to automatic dodge, which uses up no melee attack. When it ends he is spent for 1D6 melee rounds: half his normal Spd, -1 attack per melee round, no initiative (he acts last), and -2 to strike, parry and dodge.', NULL);

-- Read the result back. This batch asserts its OWN rows and nothing else.
SELECT 'seven Survival Guide common Talents' AS assertion, count(*) AS got, 7 AS want
  FROM talents WHERE system = 'nightbane' AND tier = 'common' AND source_book LIKE 'Nightbane Survival Guide p.%'
   AND name IN ('Air Swim', 'Fire Breather', 'Heal Facade', 'Severance', 'Shadow Pockets', 'Shadow Weapon', 'Speed Darkling');

SELECT 'their permanent prices and activation minimums as printed' AS assertion, count(*) AS got, 7 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name = 'Air Swim' AND acquire_ppe = 7 AND ppe = 5)
     OR (name = 'Fire Breather' AND acquire_ppe = 8 AND ppe = 10)
     OR (name = 'Heal Facade' AND acquire_ppe = 10 AND ppe = 10)
     OR (name = 'Severance' AND acquire_ppe = 15 AND ppe = 10)
     OR (name = 'Shadow Pockets' AND acquire_ppe = 16 AND ppe = 8)
     OR (name = 'Shadow Weapon' AND acquire_ppe = 15 AND ppe = 10)
     OR (name = 'Speed Darkling' AND acquire_ppe = 20 AND ppe = 15));

SELECT 'three are level-gated: Weapon 3, Severance 4, Pockets 5' AS assertion, count(*) AS got, 3 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name = 'Shadow Weapon' AND min_character_level = 3)
     OR (name = 'Severance' AND min_character_level = 4)
     OR (name = 'Shadow Pockets' AND min_character_level = 5));

SELECT 'the other four carry no level gate' AS assertion, count(*) AS got, 4 AS want
  FROM talents WHERE min_character_level IS NULL
   AND name IN ('Air Swim', 'Fire Breather', 'Heal Facade', 'Speed Darkling');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~900-nightbane-survival-guide-talents-common.sql');
