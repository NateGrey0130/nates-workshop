-- Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two - its bestiary and its notable NPCs.
-- 4 creatures (migration 074) and 0 notable NPCs (migration 072),
-- with their attacks in stat_attacks (migration 073).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~530-index-adventures-2-creatures.sql
--
-- Written by scripts/bestiary-sql.mjs from 1 worker file(s). Every
-- creature row passes creatureFormulaGaps, every value is printable ASCII,
-- and an 8-word shingle check of the prose fields against the book's cached text finds no copied run.
-- Rifts Index & Adventures, Volume Two: the four creature blocks of its adventures, printed 80-82
-- and 127-128. Every figure read off a 150 dpi page render, not the text layer, whose digit cipher
-- (!D6xlO for 1D6x10) is in the ink as well. The shape-changer of And Then There Were None is
-- named Assimilator in its own stat heading (printed 80), so that name is used rather than a
-- descriptive one. The Serpent of Gone Fishin' is stored as Lake Ontario Serpent, the lake it
-- hunts, because the bare heading would collide with every other serpent. The Drulluk prints
-- M.D.C. by location only, so its mdc is NULL and the locations are in pools_note. Attributes the
-- book leaves out are left out (the Assimilator's variable P.B., all but the Serpent's P.S.).
-- Per-level pools include level one. Not imported: the Water Serpent (printed 90, a Coalition
-- Navy reprint) and the Ukt Water Serpent (91, held as Ukt Water Serpents); the ghouls, the
-- Night Lights, the dragonmen and the Skylifter troops, prose groups with no stat block.
-- Diffed against production 2026-12-11: none of the four names or slugs is held. The ~NNN
-- number is provisional, claimed at merge by the shipping row.

INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book) VALUES
('assimilator', 'Assimilator', 'monster', 'rifts', 0, 'Diabolic', '{"IQ":"3D6","ME":"4D6","MA":"5D6","PS":"3D6","PP":"3D6","PE":"4D6","Spd":"3D6"}', NULL, NULL, '2D10x4+24', '3D4', 'MEx10+10', 'I.S.P. is M.E. x10 plus 10 per level of experience; the formula includes level one. Hit points and natural A.R. are both printed as see M.D.C.; the book lets the G.M. adjust the M.D.C. P.S. and P.E. are supernatural. P.B. is printed as variable, since it wears its victims'' looks, so no P.B. is rolled (printed 81).', NULL, 10, '{"attacks":4,"initiative":2,"strike":3}', 'Four hand to hand attacks a melee, or three psionic attacks instead. +2 on initiative, +3 to strike, +2 to save vs psionics. Horror Factor is printed as a range of 10 to 14: it starts at 10 and rises by one for each victim after the second (printed 81).', NULL, 'Nightvision 200 ft (printed 61.5 m); regenerates 2D6 M.D.C. a minute; speaks every humanoid language; sees the invisible; tracks by smell at 52%; turns invisible as the spell. Touching a being for one melee round lets it take on that being''s whole body, from 3 to 9 ft tall, along with its mental signature, so magic and psionics cannot tell it from the original; it must kill or hide the original to keep the role, and it feeds on its victims. Its face can open into a huge mouth for a mega-damage bite. In its true form it is a featureless, pale gray humanoid about 7 ft (2.1 m) tall (printed 80-81).', 'None', 'The powers of a 7th level Mind Melter (printed 81).', '3 to 9 ft (0.9 to 2.7 m) as it chooses; about 7 ft (2.1 m) in its true form', '45 to 400 lbs (18-160 kg)', '250 years', 'Any; prefers to slip into populated places', 'None', 'All humanoids', NULL, 'The unnamed killer of the adventure hook And Then There Were None, named Assimilator in its own stat heading. A cruel, clever shape-changer that boards a ship, kills the crew one at a time while wearing the faces of the dead, and flees once found out (printed 80-81).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.80-81'),
('lake-ontario-serpent', 'Lake Ontario Serpent', 'monster', 'rifts', 0, 'Anarchist or evil', '{"PS":"48"}', NULL, NULL, '1500', NULL, '1D6x10', 'M.D.C. by location: main body 1,500, head 550. The book prints only animal instincts and intelligence, a supernatural P.S. of 48 and an underwater speed of 60 mph; no other attribute is given. I.S.P. is printed with no powers named (printed 82).', NULL, 12, '{"attacks":4}', 'Four attacks a melee. +3 to strike and +2 on initiative, printed as applying against surface vessels (printed 82).', NULL, 'Sees underwater, has a good sense of direction, senses danger at 58%, is impervious to cold, and tolerates depths to 3 miles (printed 82).', NULL, NULL, '75 ft (23 m) long', '8 tons', NULL, 'Lake Ontario', NULL, NULL, NULL, 'The serpent of the adventure hook Gone Fishin'', or Moby Dick... Rifts Style: a lake predator that lives on fish and normally keeps clear of boats, but knows Captain Tiberius Kent''s vessel and attacks it on sight. Kent has hunted it for six years since it sank his brother''s ship (printed 81-82).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.82'),
('beta-9-human', 'Beta-9 Human', 'mutant monster', 'rifts', 0, 'The equivalent of miscreant or anarchist', '{"IQ":"1D6+1","ME":"1D6","MA":"1D6","PS":"12+1D6","PP":"15+2D6","PE":"5+1D6","PB":"1D6","Spd":"20+3D6"}', NULL, NULL, '25+4D6', '5D6', NULL, 'A mega-damage creature. I.Q. is high animal intelligence; P.S. is supernatural (printed 127).', NULL, 9, '{"attacks":4,"initiative":3,"strike":2,"parry":2,"dodge":4,"roll":3}', 'Four attacks a melee. +3 on initiative, +2 to strike and parry, +4 to dodge, +3 to roll with punch, fall or impact. Horror Factor 9 alone, as high as 11 or 12 in a pack (printed 127-128).', NULL, 'Prowl and ambush 70%, swims 88%, stays underwater for 30+3D6 minutes at a time, climbs 98%. Runs on all six limbs like an ape (printed 127).', 'None', 'None', '7 ft (2.1 m) tall', '350 lbs (157.5 kg)', 'Unknown', 'In theory underground, or in forests and mountains', 'None', 'None', 'None; animal', 'A one-off product of the OBERMAX transmutation serum, one of its lowest outcomes for a human: a six-limbed, scaled, spider-like person in aquamarine blue with two pairs of arms, feral and without language or society. Worth next to nothing except to a scientist, who might pay up to 100,000 credits (printed 127-128).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.127-128'),
('drulluk', 'Drulluk', 'monster', 'rifts', 0, 'The equivalent of anarchist', '{"IQ":"1D4","ME":"1D6","MA":"1D6","PS":"25+2D6","PP":"10+2D6","PE":"22+3D6","PB":"1D6","Spd":"40+3D6"}', NULL, NULL, NULL, '1D6x10', NULL, 'M.D.C. by location only, with no main body printed: head 150, arms (2) 80 each, legs (2) 175 each, tail 90. I.Q. is slightly above animal intelligence; P.S. is supernatural (printed 128).', NULL, 13, '{"attacks":4,"initiative":2,"strike":3,"parry":3,"dodge":3,"roll":1}', 'Four attacks a melee. +2 on initiative, +3 to strike, parry and dodge, +1 to roll with punch, fall or impact (printed 128).', NULL, 'Burrows through earth, clay and even rock at 50 ft per 15-second melee round; lasts long periods in low oxygen; sees in total darkness to line of sight; tracks by scent up to 1,500 ft (457 m) in any direction; prowl and ambush 60%; can stay underwater indefinitely, walking lake and river beds. Its clawed hands can grasp and handle objects to a degree (printed 128).', 'None', 'Immune to psionic mind control.', '26 ft (7.9 m) long; stands 16 ft (4.8 m) high in a semi-crouch', '12 tons', '45 years', 'N/A', 'Carathrax', 'Whoever Carathrax names', 'None; animal', 'A squat, two-legged saurian like an allosaurus with a hammerhead shark''s skull, a wide maw, strong clawed arms and a short heavy tail, bred by the mage Carathrax as laborers and shock troops. Its printed value to an arcanist is as much as 15 million credits (printed 128).', 'Rifts Adventure Sourcebook: Rifts Index & Adventures, Volume Two p.128');

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort) VALUES
('creature', 'assimilator', 'Punch (S.D.C.)', '3D6', 0, NULL, NULL, 0),
('creature', 'assimilator', 'Punch (M.D.)', '1D6', 1, NULL, NULL, 1),
('creature', 'assimilator', 'Power punch', '2D6', 1, NULL, 'Uses two melee actions.', 2),
('creature', 'assimilator', 'Bite (S.D.C.)', '6D6', 0, NULL, NULL, 3),
('creature', 'assimilator', 'Power bite', '1D6', 1, NULL, 'Uses two melee actions.', 4),
('creature', 'lake-ontario-serpent', 'Bite', '6D6', 1, NULL, NULL, 0),
('creature', 'lake-ontario-serpent', 'Body ram', '2D6x10', 1, NULL, 'Counts as two attacks.', 1),
('creature', 'beta-9-human', 'Restrained slap', '6D6', 0, NULL, 'Plus P.S. damage bonus.', 0),
('creature', 'beta-9-human', 'Punch', '1D6', 1, NULL, NULL, 1),
('creature', 'beta-9-human', 'Bite', '1D4', 1, NULL, NULL, 2),
('creature', 'beta-9-human', 'Claws', '1D4', 1, NULL, NULL, 3),
('creature', 'drulluk', 'Restrained punch', '1D4', 1, NULL, NULL, 0),
('creature', 'drulluk', 'Full strength punch', '3D6', 1, NULL, 'Plus P.S. damage bonus.', 1),
('creature', 'drulluk', 'Roundhouse punch', '1D6x10', 1, NULL, 'Counts as two attacks.', 2),
('creature', 'drulluk', 'Kick', '1D8', 1, NULL, NULL, 3),
('creature', 'drulluk', 'Leap kick', '6D6', 1, NULL, 'Plus P.S. damage bonus.', 4),
('creature', 'drulluk', 'Bite', '2D6', 1, NULL, NULL, 5);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 4 creatures are in' AS assertion, count(*) AS got, 4 AS want
  FROM creatures WHERE slug IN ('assimilator', 'lake-ontario-serpent', 'beta-9-human', 'drulluk');
SELECT 'and 0 of them are playable' AS assertion, count(*) AS got, 0 AS want
  FROM creatures WHERE playable = 1 AND slug IN ('assimilator', 'lake-ontario-serpent', 'beta-9-human', 'drulluk');
SELECT 'the creatures carry 17 attacks' AS assertion, count(*) AS got, 17 AS want
  FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('assimilator', 'lake-ontario-serpent', 'beta-9-human', 'drulluk');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~530-index-adventures-2-creatures.sql');
