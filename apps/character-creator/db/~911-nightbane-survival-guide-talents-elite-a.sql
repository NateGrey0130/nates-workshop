-- Nightbane Survival Guide - the first eight Elite Talents (printed 103-105).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local "apps/character-creator/db/~911-nightbane-survival-guide-talents-elite-a.sql"
--
-- The New Elite Talents list on printed 103 names fifteen; these are the first
-- eight in page order, A Face in the Crowd to Lend a Hand. Every row is tier
-- 'elite'. Production held 38 Talents on 2026-12-26 and none of the eight. The
-- nearest held names are different powers: Remove Facade and Reshape Facade
-- (against A Face in the Crowd), Shadows of Fear (against Forbidding Woods),
-- Deus Ex Machina (against Kill Switch), and Soul Shield (against Guardian
-- Angel).
--
-- Hand-written in the shape of ~622-dark-conversions-talents.sql, because
-- scripts/rows-sql.mjs does not write the talents table.
--
-- Printed page = cache page - 1 (page_offset 1). The cache scrambles the order
-- of printed 104, so every figure was read off a render of printed 103, 104 and
-- 105 (folios confirmed at the page foot). Abduction starts on 103 and prints
-- its limits and cost at the top of 104, above the Commanding Presence heading;
-- the cost at the top of the second column of 104 is Commanding Presence's;
-- Gorgon's Touch starts on 104 and prints its limits and cost on 105.
--
-- COSTS: acquire_ppe is the permanent price, ppe the activation minimum, and
-- ppe_note the rest of the schedule. Guardian Angel and Kill Switch print a
-- clean pair and carry no note. Forbidding Woods prints two rates for the same
-- 100-foot radius: 5 P.P.E. in its opening text and 7 on its Cost line. The
-- Cost line is stored.
-- PREREQUISITE names the Morphus trait or table as the entry prints it. Guardian
-- Angel's is an alignment, and its Morphus-only rule, printed on that same line,
-- is form_required. Abduction states no level gate, NULL.
-- Guardian Angel speaks of a single target and then of as many as two people
-- per level; both are in its description.
-- RANGE, DURATION AND SAVING THROW are short readings of the entry; NULL means
-- the book states none. Descriptions are written in our own words.

INSERT INTO talents
  (name, tier, acquire_ppe, ppe, ppe_note, min_character_level, form_required, prerequisite,
   source, source_book, system, range, duration, saving_throw, description, variant_note)
VALUES
  ('A Face in the Crowd', 'elite', 15, 10, 'to activate; plus 5 per minute of continued duration', 4, 'morphus', 'At least one monstrous or alien characteristic from any appropriate table; not open to attractive or completely human-looking Nightbane', 'import', 'Nightbane Survival Guide p.103', 'nightbane', 'Self', 'Per minute maintained', NULL, 'Hides the Morphus behind the look of an average human of the Nightbane''s own sex, with clothes and ethnicity that suit the place. The face differs with each use, so he is not recognized from one to the next. While disguised he loses all Morphus abilities (flight, claws, horns, weapon limbs, Horror Factor) but keeps his attributes, P.P.E., S.D.C. and Hit Points. The false face has a P.B. of 1D4+8. It does not mask his supernatural aura, so Hounds and Hunters still know him and can track him.', NULL),
  ('Abduction', 'elite', 20, 6, 'for the first melee round; plus 6 per additional melee round', NULL, 'morphus', 'At least one characteristic from the Alien Shape or Extraterrestrial Table', 'import', 'Nightbane Survival Guide p.103-104', 'nightbane', '90 feet (27 m) plus 10 feet (3 m) per level of experience', 'One melee round (15 seconds) per level of experience', '15 or higher; P.E. bonuses apply', 'Dark energy, seen as a vortex, a portal or a beam from above, carries one target off to a limbo-like pocket dimension. The target is unharmed but stuck there until the Talent ends, unless able to teleport dimensionally.', NULL),
  ('Commanding Presence', 'elite', 20, 12, 'for the first two minutes; plus 6 per additional two minutes', 3, 'morphus', 'An Unearthly Beauty or Angel characteristic', 'import', 'Nightbane Survival Guide p.104', 'nightbane', 'Anyone who sees the Nightbane', 'Per two minutes maintained', 'Roll under M.E.; Nightbane and other supernatural creatures are +3 to save', 'Raises the Nightbane''s M.A. by six points, to a minimum of 22. On a successful Trust/Intimidate roll, those who see him must save or be completely swayed, doing nearly anything to please him short of endangering themselves or a loved one. Those who save still regard him with awe. Cumulative with the Animal Magnetism characteristic.', NULL),
  ('Forbidding Woods', 'elite', 15, 7, '7 per 100-foot (30.5 m) radius of woods affected', 3, 'morphus', 'At least one Plant Life characteristic', 'import', 'Nightbane Survival Guide p.104', 'nightbane', '100-foot (30.5 m) radius of woodland per activation cost paid', '30 seconds (2 melee rounds) per level of experience', 'Horror Factor 16', 'Makes any moderate to dense stand of living trees (forest, jungle, city park) seem haunted, with deep shadows, threatening trees and the sense of being stalked. Anyone inside who fails to save flees in fear, confused and disoriented, and must make a Land Navigation or Navigation roll at -50% or wander lost in terror until the Talent ends. Those who save are only nervous.', NULL),
  ('Gorgon''s Touch', 'elite', 15, 10, '10 for one full melee round of the touch', 3, 'morphus', 'At least one characteristic from the Mineral Table', 'import', 'Nightbane Survival Guide p.104-105', 'nightbane', 'Touch', 'The touch lasts one melee round or until the intended victim turns to stone; the stone form and the penalties last one minute (4 melee rounds) per level of experience', '14 or higher; P.E. bonuses apply', 'A touch that turns the victim to stone. A successful save prevents it but cuts P.P., P.E. and Spd by 20%; this is cumulative, removes attribute bonuses as the scores fall, and turns the victim to stone if P.P. and P.E. drop to one. A petrified victim is immobile, unaware, shows no life signs, weighs double and cannot be destroyed; clothes and gear do not change. The touch works through clothing and most armor, but modern full body armor only if the strike roll beats its A.R. Normal strike bonuses apply, the touch does no damage, and it can be dodged or parried with an object but not with the body.', NULL),
  ('Guardian Angel', 'elite', 8, 4, NULL, 2, 'morphus', 'Principled, Scrupulous, Unprincipled or Aberrant alignment', 'import', 'Nightbane Survival Guide p.105', 'nightbane', 'Line of sight', 'Until the Nightbane cancels it, or his S.D.C. is gone and his Hit Points are down to 15', NULL, 'Places a ghostly image of the Nightbane over a chosen person. All damage aimed at that person is taken by the Nightbane instead, first from his S.D.C. and then from his Hit Points, until he is down to 15 Hit Points and the protection ends. Each use picks a single target, and it can be cast on as many as two people per level of experience.', NULL),
  ('Kill Switch', 'elite', 14, 12, NULL, 3, 'morphus', 'At least one Biomechanical characteristic', 'import', 'Nightbane Survival Guide p.105', 'nightbane', '100-foot (30.5 m) radius around the Nightbane', '1D6+1 minutes', NULL, 'Works like an electromagnetic pulse, shutting down unprotected electronics in the area: computers, phones, radios, cameras, surveillance bugs, flashlights and other small battery-powered devices. It has a 01-40% chance of knocking out the electrical system of most cars and trucks, and it erases data on unprotected drives, disks and magnetic tape. Hardened systems, such as most military electronics and sophisticated alarms, are unaffected, and so is the Nightbane''s own gear.', NULL),
  ('Lend a Hand', 'elite', 12, 6, 'for one melee round; plus 3 per additional melee round', 2, 'morphus', 'At least one Unnatural Limb or Biomechanical characteristic', 'import', 'Nightbane Survival Guide p.105', 'nightbane', NULL, 'Per melee round maintained', NULL, 'Gives another character, a mortal or a fellow Nightbane but no other supernatural being, a temporary copy of one of the Nightbane''s unnatural or weapon limbs. It either replaces the recipient''s own arm or appears as an extra limb, and the Nightbane keeps his own. The copy has everything that belongs to that limb, such as Supernatural Strength, claws or tentacles, but passes on no spells, Talents or other abilities. Usually limited to arms and hands, tails or an extra limb.', NULL);

-- Read the result back. This batch asserts its OWN rows and nothing else.
SELECT 'eight Survival Guide Elite Talents, each with a prerequisite and Morphus only' AS assertion, count(*) AS got, 8 AS want
  FROM talents WHERE system = 'nightbane' AND tier = 'elite' AND source_book LIKE 'Nightbane Survival Guide p.%'
   AND prerequisite IS NOT NULL AND form_required = 'morphus'
   AND name IN ('A Face in the Crowd', 'Abduction', 'Commanding Presence', 'Forbidding Woods',
                'Gorgon''s Touch', 'Guardian Angel', 'Kill Switch', 'Lend a Hand');

SELECT 'their permanent prices and activation minimums as printed' AS assertion, count(*) AS got, 8 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name = 'A Face in the Crowd' AND acquire_ppe = 15 AND ppe = 10)
     OR (name = 'Abduction' AND acquire_ppe = 20 AND ppe = 6)
     OR (name = 'Commanding Presence' AND acquire_ppe = 20 AND ppe = 12)
     OR (name = 'Forbidding Woods' AND acquire_ppe = 15 AND ppe = 7)
     OR (name = 'Gorgon''s Touch' AND acquire_ppe = 15 AND ppe = 10)
     OR (name = 'Guardian Angel' AND acquire_ppe = 8 AND ppe = 4)
     OR (name = 'Kill Switch' AND acquire_ppe = 14 AND ppe = 12)
     OR (name = 'Lend a Hand' AND acquire_ppe = 12 AND ppe = 6));

SELECT 'seven are level-gated: 2, 2, 3, 3, 3, 3, 4' AS assertion, count(*) AS got, 7 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name IN ('Guardian Angel', 'Lend a Hand') AND min_character_level = 2)
     OR (name IN ('Commanding Presence', 'Forbidding Woods', 'Gorgon''s Touch', 'Kill Switch') AND min_character_level = 3)
     OR (name = 'A Face in the Crowd' AND min_character_level = 4));

SELECT 'Abduction carries no level gate' AS assertion, count(*) AS got, 1 AS want
  FROM talents WHERE name = 'Abduction' AND min_character_level IS NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~911-nightbane-survival-guide-talents-elite-a.sql');
