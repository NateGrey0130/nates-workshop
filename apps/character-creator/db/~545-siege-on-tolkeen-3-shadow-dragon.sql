-- Rifts Coalition Wars: Siege on Tolkeen 3 - Sorcerers' Revenge - its bestiary and its notable NPCs.
-- 1 creatures (migration 074) and 0 notable NPCs (migration 072),
-- with their attacks in stat_attacks (migration 073).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~545-siege-on-tolkeen-3-shadow-dragon.sql
--
-- Written by scripts/bestiary-sql.mjs from 1 worker file(s). Every
-- creature row passes creatureFormulaGaps, every value is printable ASCII,
-- and an 8-word shingle check of the prose fields against the book's cached text finds no copied run.
-- Rifts Coalition Wars: Siege on Tolkeen 3 - Sorcerers' Revenge, the Shadow Dragon (description printed 109-111, stat block 112),
-- as ONE creatures row: the shadow of an ancient dragon or Dragon King is the stored tier, the shadow of an adult dragon is in
-- pools_note and in each attack's note (plan ruling 2026-12-15; not taken: two rows).
-- Every stored figure read off a 150 dpi render of cache pages 112 and 113 (folios 111 and 112 confirmed on the render; cache page =
-- printed + 1), the text layer used only to find them. The text layer's digit cipher on p.112 (5D6xlOO is 5D6x100) touches only the
-- Dragon King figures, which are not stored.
-- mdc and ppe are NULL: each is 20% of the creator's own, and the book prints only typical ranges with no dice (950-1100 and
-- 280-400 for an ancient's shadow, 500-600 and 140-200 for an adult's), which the roll grammar would read as a subtraction.
-- The ranges and the rule are prose in pools_note. Speed is the ground figure; flight is in pools_note.
-- Production matched neither Shadow Dragon nor Shadow Dragon Essence on 2026-12-16 (catalog-diff --remote, 986 rows; nearest
-- Hydra Dragon, distance 4), and no creatures or notable_npcs slug or name holds "shadow dragon".
-- Not imported: the Dragon Kings' typical figures (printed 112, no stat block) and the penalties to the creator (printed 111),
-- which are lore in the description, not stats of this row.

INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book) VALUES
('shadow-dragon', 'Shadow Dragon', 'dragon', 'rifts', 0, 'Same as its creator; typically Anarchist (30%), Diabolic (30%) or Miscreant (40%), never Aberrant', '{"IQ":"1D4+8","ME":"1D4+6","MA":"1D4+6","PS":"1D6+30","PP":"1D6+20","PE":"1D6+20","PB":"1D6+12","Spd":"1D6+12"}', NULL, NULL, NULL, NULL, NULL, 'This row is the shadow of an ancient dragon or Dragon King; the shadow of an adult dragon is the lesser tier given here. M.D.C. and P.P.E. are each 20% of the creator''s own, and the creator loses that 20% while the shadow is loose, so no formula is stored: the book prints typical ranges with no dice, M.D.C. around 950-1100 and P.P.E. around 280-400 for an ancient''s shadow, M.D.C. 500-600 and P.P.E. 140-200 for an adult''s. Adult tier: 5 hand to hand attacks a melee, every combat bonus 2 lower, bite 3D6 M.D., tail swipe 4D6, punch, wing swipe or head butt 3D6, foot claws 5D6, fire breath 4D6 M.D. at 30 ft (9 m), fire bolt 4D6 M.D. at 200 ft (61 m), size 18-24 ft (5.5 to 7.3 m), spells at 1st or 2nd level. P.S. is supernatural. Speed is on the ground; flying it is 2D4x10+220 (165 to 205 mph, 264 to 328 km). No Hit Points, S.D.C., I.S.P., A.R. or Horror Factor is printed (printed 112).', NULL, NULL, '{"attacks":7,"initiative":4,"strike":10,"parry":2,"dodge":4,"roll":3}', 'Seven hand to hand attacks a melee for an ancient''s or Dragon King''s shadow, five for an adult''s; only one spell a melee round, and it costs four melee actions. Bonuses include attribute bonuses: +4 initiative, +10 strike, +2 parry, +4 dodge, +3 roll with impact, +6 to save vs psionic attack, +12 to save vs Horror Factor. Reduce every bonus by 2 for an adult dragon''s shadow (printed 112).', 'Track by scent 60% (+20% on a blood trail), prowl 50%, land navigation 98%; it also knows every skill its creator knows, each at only 20% (printed 112).', 'Flies on bat-like wings, which it also walks and climbs with. Can teleport by magic to its creator and nowhere else; it flies everywhere else. Bio-regenerates 5D6 M.D.C. a minute. Impervious to ordinary cold, heat and fire, to disease, drugs and poison, and to possession. Ordinary M.D. weapons hurt it normally. When slain it dissolves into mist within one melee round, and no healing, restoration or resurrection works on it (printed 111-112).', 'Combat spells of levels 1 to 6 only, cast at 20% of its creator''s level: about 3rd or 4th level for an ancient''s or Dragon King''s shadow, 1st or 2nd for an adult''s. At most one spell a melee round, at four actions. It tends to cast only in the first 1D4+1 melee rounds of a charge, then forgets magic until it is down to 20-25% of its M.D.C. or needs to escape (printed 112).', 'None. It keeps a constant link to its creator, who keeps every psionic power but at half I.S.P. (printed 112).', '28-36 ft (8.5 to 11 m) as the shadow of an ancient dragon or Dragon King; 18-24 ft (5.5 to 7.3 m) as an adult''s', NULL, 'As long as its creator wants, minutes to months; usually reabsorbed once its task is done', NULL, NULL, NULL, NULL, 'Not a species but a splinter of a dragon''s own life essence, given a body by magic known only to the Dragon Kings: a long, dark, serpentine dragon with short hind legs, a thick tail, two long horns and smoky eyes, coloured by its alignment from grey to black. It is a savage, less clever id-self, loyal to its maker, who sleeps while it is loose and remembers what it does as a dream. Only adult and ancient dragons can make them, an adult two at most and an ancient four, and each one takes 20% of the creator''s M.D.C. and P.P.E. with it. If one is slain the creator loses that share for good, along with 1D4 levels and two attacks a melee, and repeated use drags the creator''s alignment toward evil. The Dragon Kings of Freehold loose them on the Coalition army at Tolkeen (printed 109-112).', 'Rifts Coalition Wars: Siege on Tolkeen 3 - Sorcerers'' Revenge p.109-112');

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort) VALUES
('creature', 'shadow-dragon', 'Bite', '4D6', 1, NULL, '3D6 M.D. for an adult dragon''s shadow.', 0),
('creature', 'shadow-dragon', 'Tail swipe', '6D6', 1, NULL, '4D6 M.D. for an adult dragon''s shadow.', 1),
('creature', 'shadow-dragon', 'Punch, wing swipe or head butt', '4D6', 1, NULL, '3D6 M.D. for an adult dragon''s shadow.', 2),
('creature', 'shadow-dragon', 'Claw strike with feet', '6D6', 1, NULL, '5D6 M.D. for an adult dragon''s shadow.', 3),
('creature', 'shadow-dragon', 'Breathe fire', '4D6+12', 1, '60 ft (18.3 m)', 'An adult dragon''s shadow: 4D6 M.D. at 30 ft (9 m).', 4),
('creature', 'shadow-dragon', 'Spit bolt of fire', '6D6+6', 1, '300 ft (91 m)', 'An adult dragon''s shadow: 4D6 M.D. at 200 ft (61 m).', 5);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 creatures are in' AS assertion, count(*) AS got, 1 AS want
  FROM creatures WHERE slug IN ('shadow-dragon');
SELECT 'and 0 of them are playable' AS assertion, count(*) AS got, 0 AS want
  FROM creatures WHERE playable = 1 AND slug IN ('shadow-dragon');
SELECT 'the creatures carry 6 attacks' AS assertion, count(*) AS got, 6 AS want
  FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('shadow-dragon');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~545-siege-on-tolkeen-3-shadow-dragon.sql');
