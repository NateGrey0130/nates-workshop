-- Rifts Dimension Book 11: Dyval - Hell Unleashed: the held Rifts creature row
-- harpies (Rifts Conversion Book One p.156-157) brought to this book's printing
-- (printed 37-39).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- a row, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~469-dyval-harpies-fix.sql
--
-- Standing ruling of 2026-12-03: an entry already held in the same system
-- takes the newest book's figures, the old ones noted in the same field. DB11
-- ruling of 2026-12-03: the held Rifts Harpies row updates in place. DB11
-- ruling of 2026-12-05: playable becomes 1, since Dyval calls the Harpy not
-- recommended as a player character rather than unavailable. The row keeps its
-- Conversion Book One source_book and names Dyval and the page beside each
-- change, as ~455 did for the Hades gargoyles, so neither survey's row count
-- moves.
--
-- Read off renders of printed 37-39 (120 dpi). Where Dyval differs:
--   I.Q. 1D6+1 (held 1D6), P.S. 2D6+9 Augmented (held 3D6), P.P. 2D6+10
--   (held 4D6), P.E. 2D6+10 (held 4D6), running Spd 2D6+8 (held 4D6); M.E.,
--   M.A., P.B. and flying Spd agree. M.D.C. 4D6+24 (held 4D6x10). S.D.C.-world
--   Hit Points gain 1D6+3 a level; four attacks in M.D.C. settings, three in
--   S.D.C. settings. Bonuses add +1 on Perception Rolls; the +2 to dodge is in
--   flight only, so it leaves the combat JSON for prose (held a flat dodge 2);
--   the +4 damage is to claw attacks (held: S.D.C. damage). Psionics by
--   percentile roll (held: standard, as humans). R.C.C. skills, level of
--   experience, healing, immunities, languages, vulnerabilities and feeding
--   behaviour are new. Allies and enemies name Dyval's Host. Life span is
--   typically half the 2,000 years.
--   Alignment, size, weight, P.P.E., Horror Factor, habitat and the stench and
--   sense good or evil abilities agree with the held row. Dyval prints no
--   attack dice (Supernatural P.S. in M.D. settings, Augmented in S.D.C.
--   settings), so the three held stat_attacks rows are compared and left as
--   they are.
--
-- Guarded on the held values, so a re-run is a no-op. The tilde number is
-- claimed at merge.

UPDATE creatures
   SET attributes = '{"IQ":"1D6+1","ME":"2D6","MA":"2D6","PS":"2D6+9","PP":"2D6+10","PE":"2D6+10","PB":"1D6","Spd":"2D6+8"}'
 WHERE slug = 'harpies'
   AND attributes = '{"IQ":"1D6","ME":"2D6","MA":"2D6","PS":"3D6","PP":"4D6","PE":"4D6","PB":"1D6","Spd":"4D6"}';

UPDATE creatures
   SET mdc = '4D6+24'
 WHERE slug = 'harpies' AND mdc = '4D6x10';

UPDATE creatures
   SET pools_note = pools_note || ' Rifts Dimension Book 11: Dyval p.37: P.S. is Augmented (Supernatural in Mega-Damage settings); I.Q. 1D6+1, P.S. 2D6+9, P.P. 2D6+10, P.E. 2D6+10 and running Spd 2D6+8 (Conversion Book One printed I.Q. 1D6, P.S. 3D6, P.P. 4D6, P.E. 4D6 and Spd 4D6); M.D.C. 4D6+24 (Conversion Book One printed 4D6x10); in S.D.C. settings Hit Points gain another 1D6+3 per level of experience.'
 WHERE slug = 'harpies' AND instr(pools_note, 'Rifts Dimension Book 11') = 0;

UPDATE creatures
   SET combat = '{"attacks":4,"perception":1}'
 WHERE slug = 'harpies' AND combat = '{"attacks":4,"dodge":2}';

UPDATE creatures
   SET bonuses_note = '+1 on Perception Rolls, +4 to damage with claw attacks, +2 to dodge in flight, +2 to save vs magic, +4 to save vs poison/toxin/drugs, +2 on all magic saving throws, per Rifts Dimension Book 11: Dyval p.39 (Conversion Book One printed +4 to S.D.C. damage, no Perception bonus, and a dodge bonus held as a flat +2). Four attacks per melee in Mega-Damage settings, three in S.D.C. settings (Dyval p.38).'
 WHERE slug = 'harpies'
   AND bonuses_note = '+4 to S.D.C. damage, +2 to save vs magic, +4 to save vs poison/toxin/drugs, +2 on all magic saving throws.';

UPDATE creatures
   SET skills_note = 'R.C.C. skills, per Rifts Dimension Book 11: Dyval p.38 (Conversion Book One printed none): Climbing 70%/60%, Detect Ambush 50%, Detect Concealment 60%, Dowsing 75%, Hunting, Land Navigation 86%, Prowl (flying) 55%, Tailing (from the sky) 80%, Tracking (people) 50%, Wilderness Survival 90%; +3% per level.'
 WHERE slug = 'harpies' AND skills_note IS NULL;

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Rifts Dimension Book 11: Dyval p.38-39 adds: winged flight with Augmented P.S.; spots a human or a corpse at two miles (3.2 km); recovers 1D6 M.D.C. or Hit Points an hour; immune to disease and to spoiled meat; poison does half damage; shrugs off heat and cold, liking 90-120 F (32-48 C) and untroubled down to freezing; a gas mask or sealed environmental armor stops the stench, and an air filter halves its penalties and costs two attacks instead of half. Speaks no human tongue, only whistles and shrieks, but understands Demongogian, Gobblely and Dragonese at 65% and picks up 1D6+1 other languages at 45%. Vulnerabilities: quick to be drawn into a fight, even against orders; after a kill it and 1D4 others in a large flock stop to feed for 2D4 melee rounds, and attackers get the initiative on feeding Harpies; it fears power and usually flees a strong foe unless it outnumbers him ten to one, and even then once he kills a third of the flock or badly hurts half of it quickly.'
 WHERE slug = 'harpies' AND instr(natural_abilities, 'Rifts Dimension Book 11') = 0;

UPDATE creatures
   SET psionics = 'Percentile roll, per Rifts Dimension Book 11: Dyval p.39: 01-15 Minor Psionic, 16-22 Major, 23-25 Master, 26-00 none; Major and Master psychics usually lead the flock. Conversion Book One printed standard, roughly the same as humans.'
 WHERE slug = 'harpies' AND psionics = 'Standard, roughly the same as humans';

UPDATE creatures
   SET occ_note = 'Not recommended as a player character, per Rifts Dimension Book 11: Dyval p.38; a creature of instinct and murder. Level of experience 1D4 on average, or as the Game Master sets.'
 WHERE slug = 'harpies' AND occ_note IS NULL;

UPDATE creatures
   SET playable = 1
 WHERE slug = 'harpies' AND playable = 0 AND occ_note LIKE 'Not recommended as a player character%';

UPDATE creatures
   SET life_span = '2,000 years, typically half that given its violent life, per Rifts Dimension Book 11: Dyval p.38; Conversion Book One printed 2,000 years'
 WHERE slug = 'harpies' AND life_span = '2,000 years';

UPDATE creatures
   SET allies = 'Mainly other Harpies and Dire Harpies; fears its Dyvalian cousins the Dire Harpies and obeys them without question, and its race has served the Lords of Dyval for millennia, per Rifts Dimension Book 11: Dyval p.39. Conversion Book One printed sometimes Peryton, Gargoyles, and demons.'
 WHERE slug = 'harpies' AND allies = 'sometimes Peryton, Gargoyles, and demons';

UPDATE creatures
   SET enemies = 'Every beautiful being, as enemy or prey; tolerates the other Host races and obeys all Greater Deevils and Deevil Lords; hates demons, the Alu, Shedim and Succubus/Incubus most, per Rifts Dimension Book 11: Dyval p.39. Conversion Book One printed humanoids in general; beautiful creatures, animal or intelligent, in particular.'
 WHERE slug = 'harpies' AND enemies = 'Humanoids in general; beautiful creatures, animal or intelligent, in particular';

UPDATE creatures
   SET description = description || ' Rifts Dimension Book 11: Dyval (pp.37-39) makes it one of the Deevil Host, answering to Lady Leviathan alongside the Dire Harpies, loosed by the thousands as shock troops and air infantry in the Minion War and set to clear battlefields of the dead and dying.'
 WHERE slug = 'harpies' AND instr(description, 'Rifts Dimension Book 11') = 0;

-- Read the result back. This script asserts its OWN row and nothing else.
SELECT 'the harpies row carries the Dyval figures' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'harpies'
   AND mdc = '4D6+24'
   AND json_extract(attributes, '$.PS') = '2D6+9'
   AND json_extract(attributes, '$.Spd') = '2D6+8'
   AND json_extract(combat, '$.perception') = 1
   AND json_extract(combat, '$.dodge') IS NULL
   AND playable = 1
   AND skills_note IS NOT NULL
   AND occ_note IS NOT NULL;

SELECT 'every changed field names Dyval' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'harpies'
   AND instr(pools_note, 'Rifts Dimension Book 11') > 0
   AND instr(bonuses_note, 'Rifts Dimension Book 11') > 0
   AND instr(natural_abilities, 'Rifts Dimension Book 11') > 0
   AND instr(psionics, 'Rifts Dimension Book 11') > 0
   AND instr(allies, 'Rifts Dimension Book 11') > 0;

SELECT 'and it keeps its Conversion Book One source' AS assertion, count(*) AS got, 1 AS want
  FROM creatures
 WHERE slug = 'harpies' AND source_book = 'Rifts Conversion Book One p.156-157'
   AND instr(enemies, 'Rifts Dimension Book 11') > 0
   AND instr(life_span, 'Rifts Dimension Book 11') > 0
   AND instr(description, 'Rifts Dimension Book 11') > 0;

SELECT 'its three attacks are untouched' AS assertion, count(*) AS got, 3 AS want
  FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug = 'harpies';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~469-dyval-harpies-fix.sql');
