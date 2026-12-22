-- Dead Reign Sourcebook 2: Dark Places - its bestiary and its notable NPCs.
-- 5 creatures (migration 074) and 0 notable NPCs (migration 072),
-- with their attacks in stat_attacks (migration 073).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~745-dead-reign-dark-places-animals.sql
--
-- Written by scripts/bestiary-sql.mjs from 1 worker file(s). Every
-- creature row passes creatureFormulaGaps, every value is printable ASCII,
-- and an 8-word shingle check of the prose fields against the book's cached text finds no copied run.
--
-- Animal quick stats from the encounter tables (printed 40-43 and 49; cache page
-- = printed page + 1). Every figure was checked against renders of printed 41,
-- 43 and 49. The bear and mountain lion blocks repeat on printed 42 and 49 with
-- the same figures. System dead-reign, S.D.C. only, no locations printed.
--
-- Bear and African Lion: production holds the bears (Canada) and the lion
-- (Africa) as rifts rows only, which a dead-reign character does not see, and
-- the figures differ, so each gets its own row. Those rows are not touched.
-- Wolf and fox (printed 40-41) get no row: production holds both with the same
-- H.P. and S.D.C. (Common Gray Wolf, Red & Gray Fox, Canada), as rifts rows.

INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book) VALUES
('mountain-lion', 'Mountain Lion (Cougar, Puma)', 'animal', 'dead-reign', 0, NULL, '{"Spd":"22"}', '4D6+10', '2D6+20', NULL, NULL, NULL, 'Spd 22 with bursts up to 44 (30 mph/48 km) for 1D4 minutes. No other attributes are printed.', NULL, NULL, '{"attacks":3,"initiative":3,"strike":6,"parry":4,"dodge":3}', '+4 to save vs Horror Factor.', 'Climb 89%/60%, Prowl 66%, Swim 44%.', 'Nightvision 200 feet (61 m). Standing leap of 20 feet (6.1 m) up or 40 feet (12.2 m) across.', NULL, NULL, NULL, NULL, NULL, 'Met along rural and urban railroad tracks and in open countryside; a sighting suggests one or more hunt nearby.', NULL, NULL, NULL, 'A big cat that fights when cornered, threatened or struck first. If the whole group freezes, 01-88% that it slips away, but it probably trails them for 1D6x10 minutes and goes for anyone who strays or lags, the injured above all. It may also carry off a pack animal or a pet smaller than a German Shepherd.', 'Dark Places p.41'),
('tiger', 'Tiger', 'animal', 'dead-reign', 0, NULL, '{"Spd":"22"}', '4D6+24', '4D6+30', NULL, NULL, NULL, 'Spd 22 (15 mph/24 km) with bursts up to 50 (35 mph/56 km) for 1D4 minutes. No other attributes are printed.', NULL, NULL, '{"attacks":4,"initiative":3,"strike":5,"parry":4,"dodge":4}', '+7 to save vs Horror Factor.', 'Climb 50%/20%, Prowl 70%, Swim 80%.', 'Nightvision 400 feet (122 m). Standing leap of 15 feet (4.6 m) up or 30 feet (9.1 m) across.', NULL, NULL, NULL, '400-700 lbs (180 to 315 kg)', NULL, 'Zoo or private-owner escapees: overgrown railroad verges, city streets, neighborhoods and the insides of buildings.', NULL, NULL, NULL, 'The biggest of the great cats, met alone or as a mated pair. It has little taste for zombies and prefers living prey: people, livestock, pack animals, dogs. It does not break off a fight while alive.', 'Dark Places p.42-43'),
('feral-hog', 'Feral Hog (Wild Pig)', 'animal', 'dead-reign', 0, NULL, '{"Spd":"20"}', '6D6+2', '2D6+8', NULL, NULL, NULL, 'Spd 20 (13.5 mph/21.6 km) with bursts up to 40 (27 mph/43 km) for 1D4 minutes. No other attributes are printed.', NULL, NULL, '{"attacks":2,"initiative":2,"strike":3,"dodge":2}', '+3 to save vs poison and disease. No parry bonus is printed.', 'Prowl 40%, Swim 50%, track by smell 50%.', 'Nightvision 60 feet (18.3 m).', NULL, NULL, NULL, '250-450 pounds (112.5 to 202.5 kg)', NULL, 'Open countryside.', NULL, NULL, NULL, 'Feral pigs roam in packs of 2D4 and are as much of a threat as wild dogs. They raid camps for food and go through whoever is in the way. One that is cornered, or wounded by an attacker who struck first, does not stop until it is dead.', 'Dark Places p.49'),
('bear', 'Bear', 'animal', 'dead-reign', 0, NULL, '{"Spd":"22"}', '1D4x10+10', '3D6+12', NULL, NULL, NULL, 'S.D.C. is doubled for Grizzly and Polar Bears. Spd 22 with bursts up to 44 (30 mph/48 km) for 2D4 minutes. No other attributes are printed.', NULL, NULL, '{"attacks":3,"initiative":1,"strike":3,"parry":2,"dodge":3}', '+3 to save vs poison and disease, +2 to save vs Horror Factor.', 'Climb 84% (trees only), Prowl 35%, Swim 80%, track by smell 66%.', 'Nightvision 120 feet (36 m).', NULL, NULL, NULL, NULL, NULL, 'Met along rural and urban railroad tracks and in open countryside; in North America usually a Black or Brown Bear.', NULL, NULL, NULL, 'An aggressive animal that singles out one person in a group of any size, turns on whoever else threatens or strikes it, and does not retreat.', 'Dark Places p.41'),
('african-lion-dead-reign', 'African Lion', 'animal', 'dead-reign', 0, NULL, '{"Spd":"18"}', '5D6+20', '4D6+20', NULL, NULL, NULL, 'Spd 18 with bursts up to 33 (22.5 mph/36 km) for 1D6 minutes. No other attributes are printed.', NULL, NULL, '{"attacks":4,"initiative":2,"strike":4,"parry":3,"dodge":4}', '+6 to save vs Horror Factor.', 'Climb 40%/20%, Prowl 60%, Swim 60%.', 'Nightvision 600 feet (183 m). Standing leap of 10 feet (3 m) up or 20 feet (6.1 m) across.', NULL, NULL, NULL, '200-400 lbs (90 to 180 kg)', NULL, 'Zoo or private-owner escapees: overgrown railroad verges, city streets, neighborhoods and the insides of buildings.', NULL, NULL, NULL, 'Mostly nocturnal. A pride is 4-8 adults, though escapees are met 1D4 at a time. It has little taste for zombies and prefers living prey: people, livestock, pack animals, dogs. It does not break off a fight while alive.', 'Dark Places p.42-43');

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort) VALUES
('creature', 'mountain-lion', 'Claws', '2D6', 0, NULL, NULL, 0),
('creature', 'mountain-lion', 'Bite', '2D4', 0, NULL, NULL, 1),
('creature', 'tiger', 'Claws', '2D6+8', 0, NULL, NULL, 0),
('creature', 'tiger', 'Bite', '2D6+2', 0, NULL, NULL, 1),
('creature', 'feral-hog', 'Bite', '1D6+1', 0, NULL, NULL, 0),
('creature', 'feral-hog', 'Head Butt or Stomp', '1D4', 0, NULL, NULL, 1),
('creature', 'feral-hog', 'Trample', '1D8', 0, NULL, NULL, 2),
('creature', 'feral-hog', 'Charging Ram/Body Block', '1D8', 0, NULL, 'Counts as two attacks. 01-90% chance to knock a human down; the victim loses initiative and two melee attacks.', 3),
('creature', 'bear', 'Claws', '1D6+6', 0, NULL, NULL, 0),
('creature', 'bear', 'Bite', '1D6+2', 0, NULL, NULL, 1),
('creature', 'african-lion-dead-reign', 'Claws', '2D6+4', 0, NULL, NULL, 0),
('creature', 'african-lion-dead-reign', 'Bite', '2D6', 0, NULL, NULL, 1);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 creatures are in' AS assertion, count(*) AS got, 5 AS want
  FROM creatures WHERE slug IN ('mountain-lion', 'tiger', 'feral-hog', 'bear', 'african-lion-dead-reign');
SELECT 'and 0 of them are playable' AS assertion, count(*) AS got, 0 AS want
  FROM creatures WHERE playable = 1 AND slug IN ('mountain-lion', 'tiger', 'feral-hog', 'bear', 'african-lion-dead-reign');
SELECT 'the creatures carry 12 attacks' AS assertion, count(*) AS got, 12 AS want
  FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('mountain-lion', 'tiger', 'feral-hog', 'bear', 'african-lion-dead-reign');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~745-dead-reign-dark-places-animals.sql');
