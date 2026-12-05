-- Rifts Dimension Book 10: Hades - Pits of Hell: the held Rifts Jinn
-- (jinn-africa, Rifts World Book 4: Africa p.69-70) brought to this book's
-- printing (printed 73-75).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~453-hades-jinn-africa-fix.sql
--
-- Standing ruling of 2026-12-03: an entry already held in the same system
-- takes the newest book's figures, the old ones noted in the same field.
-- Ruling of 2026-12-04: jinn-africa keeps its World Book 4 source_book and
-- names this book and page in each corrected text, so neither survey's row
-- count moves. No second Rifts Jinn is added; the Palladium Fantasy row jinn
-- is not touched.
--
-- Read off renders of printed 73-75. Where Hades differs from the held row:
--   alignment: Aberrant 5%, Diabolic 50%, Miscreant 25%, Anarchist 20%
--     (held: any evil or selfish).
--   bonuses at night: +2 initiative (held +4) and +2 Perception, +5 pull punch
--     (held +6), +4 on all saves (held +6, horror factor included); strike,
--     parry, dodge, flight dodge and roll unchanged. Six attacks, +1 at
--     levels 5, 10 and 15 (held: no progression).
--   pools: P.P.E. +10 per level, I.S.P. +1D8 per level, and the S.D.C.-setting
--     figures (2D4x10 + P.E. Hit Points, 1D6x10+30 S.D.C., A.R. 14).
--   natural abilities: bio-regenerates 3D6 M.D. once per melee round (held:
--     each minute); languages at 95%; breathes without air; impervious to
--     toxic gases; the fuller vulnerability list and the airtight container.
--   level 1D6+3; habitat, allies and enemies as Hades prints them; the three
--     W.P.s of choice lean to Ancient weapons; the body block's knock-down
--     applies to a foe 30 feet (9.1 m) tall or smaller.
--   Unchanged: attributes, M.D.C., P.P.E., I.S.P., Horror Factor, size,
--     weight, skills, spell lists, psionics.
--
-- Guarded on the held text, so a re-run is a no-op. The tilde number is
-- claimed at merge.

UPDATE creatures
   SET alignment = 'Aberrant (5%), Diabolic (50%), Miscreant (25%) or Anarchist (20%), per Rifts Dimension Book 10: Hades p.73; World Book 4 printed any evil or selfish'
 WHERE slug = 'jinn-africa'
   AND alignment = 'Any evil or selfish';

UPDATE creatures
   SET combat = '{"attacks":6,"initiative":2,"strike":4,"parry":3,"dodge":3}'
 WHERE slug = 'jinn-africa'
   AND combat = '{"attacks":6,"initiative":4,"strike":4,"parry":3,"dodge":3}';

UPDATE creatures
   SET bonuses_note = 'At night, in addition to attribute bonuses: +2 on initiative and Perception Rolls, +4 to strike, +3 to parry and dodge, +4 to dodge in flight, +5 to pull punch, +4 to roll with impact, +4 on all saving throws. Six attacks per melee, +1 at levels 5, 10 and 15. Halve bonuses and attacks in the daytime, rounding down; in Hades it is always night. (Rifts Dimension Book 10: Hades p.74; World Book 4 printed +4 on initiative, +6 to pull punch and +6 on all saving throws including horror factor.) Two attacks per melee if attacking by magic instead (World Book 4).'
 WHERE slug = 'jinn-africa'
   AND bonuses_note = '+4 dodge in flight, +6 pull punch, +4 roll with impact, +6 on all saving throws including horror factor; all in addition to attribute bonuses. Two attacks per melee if attacking by magic instead. Halve bonuses and attacks in daytime.';

UPDATE creatures
   SET pools_note = pools_note || ' P.P.E. gains 10 and I.S.P. 1D8 per level, and in S.D.C. settings it has 2D4x10 + P.E. Hit Points, 1D6x10+30 S.D.C. and A.R. 14 (Rifts Dimension Book 10: Hades p.73, 75).'
 WHERE slug = 'jinn-africa'
   AND instr(pools_note, 'Rifts Dimension Book 10') = 0
   AND instr(pools_note, '(the book does not say per foot; up to 24 ft).') > 0;

UPDATE creatures
   SET natural_abilities = replace(natural_abilities,
         'regenerates 3D6 M.D. each minute; understands every language by magic;',
         'regenerates 3D6 M.D. once per melee round (Rifts Dimension Book 10: Hades p.74; World Book 4 printed each minute); understands and speaks every language by magic at 95% (Hades p.74); breathes without air indefinitely and is impervious to toxic gases (Hades p.73-74);')
         || ' Hades (Rifts Dimension Book 10 p.74-75) adds: spell magic, magic weapons and creatures of magic, their bites and punches included, hurt it; holy weapons do double damage; silver does double damage in S.D.C. settings; most ordinary weapons, S.D.C. or M.D. (explosives, bullets, energy blasts, fists), do not hurt it; and a sealed airtight container traps it if it can be got inside as mist.'
 WHERE slug = 'jinn-africa'
   AND instr(natural_abilities, 'regenerates 3D6 M.D. each minute; understands every language by magic;') > 0;

UPDATE creatures
   SET skills_note = replace(skills_note,
         'plus three W.P. of choice.',
         'plus three W.P. of choice (any, though it tends to prefer Ancient weapons, per Rifts Dimension Book 10: Hades p.74).')
 WHERE slug = 'jinn-africa'
   AND instr(skills_note, 'plus three W.P. of choice.') > 0;

UPDATE creatures
   SET occ_note = 'Not available as a player character; NPC or villain only. Level 1D6+3 on average (Rifts Dimension Book 10: Hades p.74).'
 WHERE slug = 'jinn-africa'
   AND occ_note = 'Not available as a player character; NPC or villain only.';

UPDATE creatures
   SET habitat = 'Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere in the Megaverse, per Rifts Dimension Book 10: Hades p.75; World Book 4 printed native to an alien dimension, may turn up anywhere'
 WHERE slug = 'jinn-africa'
   AND habitat = 'Native to an alien dimension; may turn up anywhere';

UPDATE creatures
   SET allies = 'Fellow demons of Hades; bound to Set by the Curse of Thoth. Hades (Rifts Dimension Book 10 p.75): works with the demons of Hades but holds itself above all of them, treats Lesser Demons, Sub-Demons and the Fallen as slaves and idiots, and envies the Raksasha.'
 WHERE slug = 'jinn-africa'
   AND allies = 'Fellow demons of Hades; bound to Set by the Curse of Thoth';

UPDATE creatures
   SET enemies = 'Humanoids generally and the forces of good. Hades (Rifts Dimension Book 10 p.75): loathes the minions of Dyval, Imps, Deevils, Devilkins and Beasts most; hates and somewhat fears dragons, Faerie Folk and other creatures of magic; the forces of good are fools and mortals are playthings.'
 WHERE slug = 'jinn-africa'
   AND enemies = 'Humanoids generally and the forces of good';

UPDATE stat_attacks
   SET note = '01-65% chance to knock down a target 30 feet (9.1 m) tall or smaller (loses one melee attack and initiative); counts as two attacks. The size limit is from Rifts Dimension Book 10: Hades p.74.'
 WHERE owner_kind = 'creature' AND owner_slug = 'jinn-africa' AND name = 'Body block/ram'
   AND note = '65% chance to knock the target down (loses one melee attack and initiative); counts as two attacks';

-- Read-backs.

SELECT 'jinn-africa carries the Hades alignment, initiative, level and habitat, the old ones noted' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'jinn-africa'
   AND source_book = 'Rifts World Book 4: Africa p.69-70'
   AND instr(alignment, 'Aberrant (5%), Diabolic (50%)') > 0 AND instr(alignment, 'World Book 4 printed any evil or selfish') > 0
   AND combat = '{"attacks":6,"initiative":2,"strike":4,"parry":3,"dodge":3}'
   AND instr(occ_note, 'Level 1D6+3 on average') > 0
   AND instr(habitat, 'Hades p.75; World Book 4 printed native to an alien dimension') > 0;

SELECT 'its bonuses are the Hades ones with the World Book 4 figures noted' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'jinn-africa'
   AND instr(bonuses_note, '+5 to pull punch, +4 to roll with impact, +4 on all saving throws') > 0
   AND instr(bonuses_note, '+1 at levels 5, 10 and 15') > 0
   AND instr(bonuses_note, 'World Book 4 printed +4 on initiative, +6 to pull punch and +6 on all saving throws') > 0;

SELECT 'its pools, abilities, skills, allies and enemies name Hades once each' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'jinn-africa'
   AND (length(pools_note) - length(replace(pools_note, 'Rifts Dimension Book 10', ''))) = length('Rifts Dimension Book 10')
   AND instr(pools_note, '1D6x10+30 S.D.C. and A.R. 14') > 0
   AND instr(natural_abilities, 'once per melee round (Rifts Dimension Book 10: Hades p.74; World Book 4 printed each minute)') > 0
   AND instr(natural_abilities, 'each minute; understands every language') = 0
   AND instr(natural_abilities, 'sealed airtight container') > 0
   AND instr(skills_note, 'tends to prefer Ancient weapons') > 0
   AND instr(allies, 'envies the Raksasha') > 0
   AND instr(enemies, 'Devilkins and Beasts') > 0;

SELECT 'the body block names the 30-foot limit and still has four attacks beside it' AS assertion, count(*) AS got, 4 AS want
  FROM stat_attacks
 WHERE owner_kind = 'creature' AND owner_slug = 'jinn-africa'
   AND (name <> 'Body block/ram' OR instr(note, '30 feet (9.1 m) tall or smaller') > 0);

SELECT 'still one Rifts Jinn: this book adds no second' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE system = 'rifts' AND (name LIKE 'Jinn%' OR slug LIKE 'jinn%');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~453-hades-jinn-africa-fix.sql');
