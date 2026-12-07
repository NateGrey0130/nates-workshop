-- Rifts World Book 1: Vampire Kingdoms - its bestiary and its notable NPCs.
-- 1 creatures (migration 074) and 0 notable NPCs (migration 072),
-- with their attacks in stat_attacks (migration 073).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~485-vampire-kingdoms-master-vampire.sql
--
-- Written by scripts/bestiary-sql.mjs from 1 worker file(s). Every
-- creature row passes creatureFormulaGaps, every value is printable ASCII,
-- and an 8-word shingle check of the prose fields against the book's cached text finds no copied run.

INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book) VALUES
('rifts-master-vampire', 'Master Vampire', 'undead', 'rifts', 0, 'Any evil; radiates supernatural evil', '{"IQ":"14+2D6","ME":"10+3D6","MA":"12+3D6","PS":"18+3D6","PP":"10+3D6","PE":"18+1D6","PB":"16+2D6","Spd":"10+4D6"}', '3D6x10', NULL, NULL, '1D6x10', '3D6x10', 'Printed as a Hit Point Equivalent of 3D6x10; M.D.C. equivalent not applicable, because the vampire is nearly impervious to weapons, mega-damage ones included, and is hurt only by a few S.D.C. items and magic (printed 14).', NULL, 14, '{"attacks":6,"initiative":3}', 'On top of attribute bonuses: +5 save vs Horror Factor, +3 initiative, impervious to every form of mind control and to psionic and magic sleep and paralysis. A master psionic, saving vs psionics on 10 or better. Up to two psionic attacks a melee may be combined with physical ones (two psionic plus two hand to hand); each psionic attack is worth about two hand to hand attacks. Against another vampire all damage goes to hit points and the P.S. damage bonus applies: bite 3D6, restrained punch 1D4, full strength punch 3D6, power punch 6D6 (two attacks).', 'Keeps the skills of its former life with the I.Q. bonus only (O.C.C. bonuses are forgotten), frozen where they stood when it was turned. Three new skills per hundred years as a vampire, at second level proficiency and never increasing, from Communication, Domestic, Piloting, Technical, Rogue, Wilderness and Weapon Proficiencies.', 'Makes secondary vampires with the slow kill; nightvision, metamorphosis, regeneration and invulnerability to mega-damage, set out in the shared Vampire Powers section that follows the R.C.C.s. Mind control over lesser vampires costs it no I.S.P.; its other psionic powers are the vampire set described there too. Borgs cannot be turned, but a humanoid with cybernetics or prosthetics can: the implants are expelled and undead limbs and organs grow in their place.', 'Any magic known in life is kept but frozen, never growing in power or experience; it cannot learn new spells or raise its personal P.P.E.', 'Master psionic, I.S.P. 3D6x10; vampire-over-vampire mind control at no I.S.P. cost, plus a handful of I.S.P. powers from the Vampire Powers section.', 'Varies, generally human', 'Varies, generally human', NULL, NULL, NULL, NULL, NULL, 'The Rifts vampire at the top of an intelligence''s hierarchy: uncommon, always evil, usually a turned human of either sex, and not recommended as a player character (printed 14).', 'Rifts World Book 1: Vampire Kingdoms p.14');

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort) VALUES
('creature', 'rifts-master-vampire', 'Killing Bite', '3D6', 1, 'melee', NULL, 0),
('creature', 'rifts-master-vampire', 'Restrained Punch', '4D6', 0, 'melee', 'S.D.C., plus P.S. damage bonus', 1),
('creature', 'rifts-master-vampire', 'Full Strength Punch', '2D6', 1, 'melee', NULL, 2),
('creature', 'rifts-master-vampire', 'Power Punch', '1D4x10', 1, 'melee', 'Counts as two attacks', 3);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 creatures are in' AS assertion, count(*) AS got, 1 AS want
  FROM creatures WHERE slug IN ('rifts-master-vampire');
SELECT 'and 0 of them are playable' AS assertion, count(*) AS got, 0 AS want
  FROM creatures WHERE playable = 1 AND slug IN ('rifts-master-vampire');
SELECT 'the creatures carry 4 attacks' AS assertion, count(*) AS got, 4 AS want
  FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('rifts-master-vampire');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~485-vampire-kingdoms-master-vampire.sql');
