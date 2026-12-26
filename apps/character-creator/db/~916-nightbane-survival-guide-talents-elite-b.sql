-- Nightbane Survival Guide - the last seven Elite Talents (printed 105-107).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local "apps/character-creator/db/~916-nightbane-survival-guide-talents-elite-b.sql"
--
-- The New Elite Talents list on printed 103 names fifteen; these are the last
-- seven, Nightshade to Zombie Master, after the eight in ~913. Every row is
-- tier 'elite'. Production held 46 Talents on 2026-12-26 and none of the seven.
-- The nearest held names are different powers: Lord/Lady of the Wild commands
-- animals where Voice of the Beast only talks to them, Anti-Arcane is a shield
-- against magic where Spelljack takes a spell over, and See Truth and the two
-- Mirror Talents do not empower a mirror as True Reflection does.
--
-- Hand-written in the shape of ~622-dark-conversions-talents.sql, because
-- scripts/rows-sql.mjs does not write the talents table.
--
-- Printed page = cache page - 1 (page_offset 1). The cache scrambles the order
-- of printed 106, so every figure was read off a render of printed 105, 106 and
-- 107 (folios 106 and 107 confirmed at the page foot). Spelljack starts on 105
-- and ends on 106; True Reflection starts on 106 and ends on 107.
--
-- COSTS: acquire_ppe is the permanent price, ppe the activation minimum, and
-- ppe_note the rest of the schedule. Nightshade, Vicious Cycle and Voice of the
-- Beast print a clean pair and carry no note. Spelljack prints no flat cost, a
-- quarter of the spell's own, so ppe is 0 and the note says it varies.
-- THE TAINT prints two readings: its text counts only the P.P.E. spent on
-- damage (8 P.P.E. for 4D6), and its Cost line puts 9 P.P.E. to activate in
-- front of that. The Cost line is stored.
-- ZOMBIE MASTER also prints two: one corpse per level (Limitations), and one
-- corpse plus one more per level (Cost line). The Limitations line is stored.
-- FORM: True Reflection says nothing on which form can use it, NULL. Vicious
-- Cycle prints only that it cannot affect the Facade, stored as morphus.
-- LEVEL: Voice of the Beast states no level gate, NULL.
-- PREREQUISITE names the Morphus trait or table as the entry prints it.
-- RANGE, DURATION AND SAVING THROW are short readings of the entry; NULL means
-- the book states none. Descriptions are written in our own words.

INSERT INTO talents
  (name, tier, acquire_ppe, ppe, ppe_note, min_character_level, form_required, prerequisite,
   source, source_book, system, range, duration, saving_throw, description, variant_note)
VALUES
  ('Nightshade', 'elite', 15, 11, NULL, 5, 'morphus', 'At least one Plant or Extraterrestrial characteristic', 'import', 'Nightbane Survival Guide p.105', 'nightbane', '20-foot (6 m) radius around the Nightbane, plus 5 feet (1.5 m) per level of experience', 'Sleep lasts up to 2D4+2 minutes', '16 or higher (non-lethal poison)', 'Gives off an airborne scent that affects everyone who breathes it in. Those who fail to save drop into a deep, comatose sleep. Those who save still lose one attack per melee round and are -2 on all combat rolls and -10% on all skills. A sleeper who is attacked wakes at once and defends with full bonuses.', NULL),
  ('Spelljack', 'elite', 20, 0, 'varies: one quarter of the P.P.E. cost of the spell being taken over, rounded up', 4, 'morphus', 'At least one characteristic from the Fantasy or Infernal Table', 'import', 'Nightbane Survival Guide p.105-106', 'nightbane', 'The caster or target must be within 25 feet (7.6 m), plus 5 feet (1.5 m) per level of experience', 'As the spell; a Living Spell is controlled for 1D4 minutes per level of experience', 'None for an ordinary spell; a Living Spell needs 15', 'Takes control of a spell cast by, or on, someone or something in range. The Nightbane can cancel it, let it run, cut its duration, range or area, or take over whoever it affects. To catch a spell of instant duration he must beat the caster on initiative, using his own initiative bonus; if he loses, the spell goes off as the caster meant it to. A Living Spell that fails its save must obey him completely for the duration, and is likely to be angry or feel threatened afterward. Works on spell magic only, not on rituals, wards, circles, runes or magic weapons.', NULL),
  ('The Taint', 'elite', 18, 9, 'to activate; plus 2 per 1D6 of damage, up to 6 (3D6) per level of experience; spent even on a miss', 3, 'morphus', 'At least one characteristic from the Undead or Victim Table', 'import', 'Nightbane Survival Guide p.106', 'nightbane', 'Touch', 'One melee round per activation', 'Save vs magic; success reduces the damage to one third', 'A touch that rots and corrodes whatever it reaches, object or living being. It does 1D6 damage per 2 P.P.E. put into the damage, and 30% more to Night Princes and Nightlords. A Natural A.R. gives no protection. Skill rolls to repair a damaged object are at -20%. Living victims regain S.D.C. and Hit Points at half the usual rate, medical skills used on them are at -20%, and magical and psionic healing is half as effective. The touch can be dodged or parried, but whatever parries it, a limb included, takes the damage. If the attack continues, the Nightbane''s Horror Factor against the victim is +2. A victim taken below zero Hit Points is -10% to save vs coma/death.', NULL),
  ('True Reflection', 'elite', 20, 5, 'for a pocket mirror; 10 medium (head to half-torso size), 15 full-body or larger, 20 for a wall or ceiling up to 100 feet (30.5 m) long', 3, NULL, 'At least one Artificial or Unusual Facial Feature characteristic', 'import', 'Nightbane Survival Guide p.106-107', 'nightbane', 'Touch', '5 minutes', 'Horror Factor 14 for Miscreant and Diabolic viewers, 10 for Aberrant', 'Empowers a mirror to show what is really in front of it: shape-changers in their true form, a Nightbane in Facade as his Morphus (never the reverse), people hidden by illusion or metamorphosis magic, and a possessing being as a ghostly image around its host. Vampires cast no reflection. Anyone watching can judge the alignment of the person reflected. Humans, Wampyrs, Guardians, awakened Dopplegangers and Nightbane are affected by their own image. Principled and Scrupulous: +2 to save vs Horror Factor and magic for 1D4 days, the first time only. Unprincipled: +1 to save vs Horror Factor for 1D4 days. Anarchist: every flaw exaggerated, no modifier. Miscreant, Diabolic and Aberrant: on a failed save they lose initiative and one attack and try to flee for 1D6 minutes, each time they look, and the first time are also at -2 on initiative for 1D4 days. Supernaturally evil beings, Nightlords and Night Princes among them, are revealed but not affected.', NULL),
  ('Vicious Cycle', 'elite', 10, 5, NULL, 3, 'morphus', 'At least one characteristic from the Victim or Disproportional Table', 'import', 'Nightbane Survival Guide p.107', 'nightbane', 'Self', 'One melee round per level of experience', NULL, 'The Nightbane grows more imposing and aggressive: his P.S. and S.D.C. rise by 20% and he gains one attack per melee round. It cannot affect the Facade.', NULL),
  ('Voice of the Beast', 'elite', 10, 5, NULL, NULL, 'morphus', 'At least one Animal characteristic', 'import', 'Nightbane Survival Guide p.107', 'nightbane', NULL, 'As long as the Nightbane speaks only with the animal; saying anything to anyone else ends it', NULL, 'Lets the Nightbane talk with the kind of animal, or animals, whose traits he bears. He does it either by eye contact, much like telepathy, or by the animal''s own sounds, and must choose which when he acquires the Talent. The animal treats him as a friendly member of its species and hears him out, but he can only ask, not command, and it decides for itself whether to answer or help. It keeps an animal''s intelligence and outlook, so it can answer only simple questions about what it knows.', NULL),
  ('Zombie Master', 'elite', 20, 11, 'per corpse animated, up to one corpse per level of experience; all can be raised in the same action', 3, 'morphus', 'An Infernal or Undead Morphus', 'import', 'Nightbane Survival Guide p.107', 'nightbane', 'The animated dead must stay within 300 feet (91.5 m) of the Nightbane', '5 minutes per level of experience', NULL, 'Animates and controls the dead, one human or animal corpse per level of experience. They have the statistics of the dead raised by the Create Zombie ritual (Through the Glass Darkly p.59). Only the bodies of mortals can be used, not those of supernatural beings, though a Nightbane who died in Facade counts as mortal. If the Nightbane is incapacitated or killed, his dead keep to their last order until they are destroyed or the Talent runs out.', NULL);

-- Read the result back. This batch asserts its OWN rows and nothing else.
SELECT 'seven Survival Guide Elite Talents, each with a prerequisite' AS assertion, count(*) AS got, 7 AS want
  FROM talents WHERE system = 'nightbane' AND tier = 'elite' AND source_book LIKE 'Nightbane Survival Guide p.%'
   AND prerequisite IS NOT NULL
   AND name IN ('Nightshade', 'Spelljack', 'The Taint', 'True Reflection', 'Vicious Cycle',
                'Voice of the Beast', 'Zombie Master');

SELECT 'their permanent prices and activation minimums as printed' AS assertion, count(*) AS got, 7 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name = 'Nightshade' AND acquire_ppe = 15 AND ppe = 11)
     OR (name = 'Spelljack' AND acquire_ppe = 20 AND ppe = 0 AND ppe_note LIKE 'varies: one quarter%')
     OR (name = 'The Taint' AND acquire_ppe = 18 AND ppe = 9)
     OR (name = 'True Reflection' AND acquire_ppe = 20 AND ppe = 5)
     OR (name = 'Vicious Cycle' AND acquire_ppe = 10 AND ppe = 5)
     OR (name = 'Voice of the Beast' AND acquire_ppe = 10 AND ppe = 5)
     OR (name = 'Zombie Master' AND acquire_ppe = 20 AND ppe = 11));

SELECT 'six are level-gated: 3, 3, 3, 3, 4, 5' AS assertion, count(*) AS got, 6 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name IN ('The Taint', 'True Reflection', 'Vicious Cycle', 'Zombie Master') AND min_character_level = 3)
     OR (name = 'Spelljack' AND min_character_level = 4)
     OR (name = 'Nightshade' AND min_character_level = 5));

SELECT 'Voice of the Beast carries no level gate' AS assertion, count(*) AS got, 1 AS want
  FROM talents WHERE name = 'Voice of the Beast' AND min_character_level IS NULL;

SELECT 'six are Morphus only and True Reflection names no form' AS assertion, count(*) AS got, 7 AS want
  FROM talents WHERE source_book LIKE 'Nightbane Survival Guide p.%'
   AND ((name = 'True Reflection' AND form_required IS NULL)
     OR (name IN ('Nightshade', 'Spelljack', 'The Taint', 'Vicious Cycle', 'Voice of the Beast', 'Zombie Master')
         AND form_required = 'morphus'));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~916-nightbane-survival-guide-talents-elite-b.sql');
