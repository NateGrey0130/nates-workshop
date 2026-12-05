-- Rifts Dimension Book 10: Hades - Pits of Hell: the six held Worms of Taut
-- (Rifts Conversion Book One p.185-190) brought to this book's printing
-- (printed 106-112).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~454-hades-taut-worms-fix.sql
--
-- Standing ruling of 2026-12-03: an entry already held in the same system
-- takes the newest book's figures, the old ones noted in the same field. DB10
-- ruling of 2026-12-03: the held same-system worms update in place where this
-- book differs. Each row keeps its Conversion Book One source_book and names
-- this book and page in each corrected text, as ~453 did for jinn-africa, so
-- neither survey's row count moves.
--
-- Read off renders of printed 106-112. Where Hades differs from the held rows:
--   Blow Worm (107-108): I.Q. 1D4+1 (held none); weighs 1D6+4 tons (held 1D4);
--     native to the northern parts of Hades; the glob's size, range and effects.
--   Fire Worm (108): enemies are all living beings (held none); throughout
--     Hades, not flourishing on the Palladium World or Earth; impervious to
--     magic fire too; 1D4 encountered at a time.
--   Nippers (108-109): bite 2D4 M.D. (held 1D8 or 2D4); a full strength strike
--     of 1D6 M.D. (held none); anywhere in Hades; pack sizes and territory.
--   Serpent Beast (109-110): I.Q. 1D6+5 (held 1D4+5); 1D4x10+40 Hit Points on
--     S.D.C. worlds (held 1D4+40); +2 on Perception and +1 to disarm; scent and
--     blood-smell figures; the poison's save; its sale value; most common in
--     the South of Hades.
--   Tri-Fang (110-111): its sale value; anywhere in Hades.
--   Tomb Worm (111-112): I.Q. 1D4 (held none); anywhere in Hades; swarm and
--     litter sizes; allies none per se (held empty).
--   Unchanged: every M.D.C., P.P.E., Horror Factor, life span, attack count and
--     the other attributes and bonuses.
--
-- Guarded on the held text, so a re-run is a no-op. The tilde number is
-- claimed at merge.

-- Blow Worm.

UPDATE creatures
   SET attributes = '{"IQ":"1D4+1","ME":"1D6","MA":"1D6","PS":"4D6+30","PP":"1D6+10","PE":"2D6+18","PB":"1D6","Spd":"2D6"}',
       pools_note = pools_note || '. I.Q. 1D4+1, very low animal intelligence, per Rifts Dimension Book 10: Hades p.107; Conversion Book One printed no I.Q.'
 WHERE slug = 'taut-blow-worms'
   AND attributes = '{"ME":"1D6","MA":"1D6","PS":"4D6+30","PP":"1D6+10","PE":"2D6+18","PB":"1D6","Spd":"2D6"}'
   AND instr(pools_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET weight = '1D6+4 tons, per Rifts Dimension Book 10: Hades p.107; Conversion Book One printed 1D4 tons'
 WHERE slug = 'taut-blow-worms' AND weight = '1D4 tons';

UPDATE creatures
   SET habitat = 'The northern parts of Hades, per Rifts Dimension Book 10: Hades p.108; needs a cool, preferably dark, damp environment and burrows in soft earth, not clay or bedrock; dies in 1D4 days in hot sun. Conversion Book One printed infrequent worldwide as a result of summoning.'
 WHERE slug = 'taut-blow-worms'
   AND habitat = 'Infrequent worldwide as a result of summoning; needs a cool, dark, damp burrowing environment; dies in 1D4 days in hot sun';

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Hades (Rifts Dimension Book 10 p.107-108): the glob is about 18 feet (5.5 m) across with a range of 60 feet (18.3 m), dodged to avoid; it cuts a victim to one eighth speed and one melee action (a P.S. of 24 or more: one third speed and half the actions), takes about 10 melee actions to pull free of, and smothers a victim without an independent air supply, unconscious in four melees and dead in eight. One glob attack per melee round.'
 WHERE slug = 'taut-blow-worms'
   AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

-- Fire Worm.

UPDATE creatures
   SET enemies = 'All living beings are considered prey, per Rifts Dimension Book 10: Hades p.108; Conversion Book One printed none'
 WHERE slug = 'taut-fire-worms' AND enemies = 'None';

UPDATE creatures
   SET habitat = 'Throughout Hades, especially the Thorn Forest, the Death Mire and the Eastern Fire Planes, and does not seem to flourish on the Palladium World or Earth, per Rifts Dimension Book 10: Hades p.108. Conversion Book One printed infrequent worldwide via summoning, preferring hot, dry climates and the Yin-Sloth Jungles, and dying quickly in cold.'
 WHERE slug = 'taut-fire-worms'
   AND habitat = 'Infrequent worldwide via summoning; prefers hot/dry climates and the Yin-Sloth Jungles; dies quickly in cold';

UPDATE creatures
   SET natural_abilities = replace(natural_abilities, 'impervious to fire, vulnerable to cold.',
         'impervious to all fire and heat, magic fire included (Rifts Dimension Book 10: Hades p.108), vulnerable to cold. 1D4 are encountered at a time and they prefer dry, rocky terrain (Hades p.108).')
 WHERE slug = 'taut-fire-worms'
   AND instr(natural_abilities, 'impervious to fire, vulnerable to cold.') > 0;

-- Nippers.

UPDATE stat_attacks
   SET damage = '2D4 M.D.',
       note = 'Rifts Dimension Book 10: Hades p.109 prints 2D4 M.D.; Conversion Book One printed 1D8 or 2D4 M.D.'
 WHERE owner_kind = 'creature' AND owner_slug = 'taut-nippers' AND name = 'Bite'
   AND damage = '1D8 or 2D4 M.D.';

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort)
SELECT 'creature', 'taut-nippers', 'Full Strength Strike', '1D6 M.D.', 1, 'melee',
       'Rifts Dimension Book 10: Hades p.109; not in Conversion Book One', 3
 WHERE EXISTS (SELECT 1 FROM creatures WHERE slug = 'taut-nippers')
   AND NOT EXISTS (SELECT 1 FROM stat_attacks
                    WHERE owner_kind = 'creature' AND owner_slug = 'taut-nippers' AND name = 'Full Strength Strike');

UPDATE stat_attacks
   SET name = 'Restrained Tail Whip'
 WHERE owner_kind = 'creature' AND owner_slug = 'taut-nippers' AND name = 'Tail Whip';

UPDATE creatures
   SET habitat = 'Anywhere in Hades, preferring forests, mountains and underground environments, per Rifts Dimension Book 10: Hades p.109. Conversion Book One printed infrequent worldwide via summoning, flourishing in the Central and South American jungles.'
 WHERE slug = 'taut-nippers'
   AND habitat = 'Infrequent worldwide via summoning; flourish in Central/South American jungles; still uncommon overall';

UPDATE creatures
   SET description = description || ' Hades (Rifts Dimension Book 10 p.108): found in loose packs of up to 15-20, usually 2D4 at most; one Nipper holds a territory of a two mile (3.2 km) radius and a pack of six or more about 25 miles (40 km); it chases an intruder 1D4 miles; easier to train than other Worms of Taut, but even a trained one has a 50/50 chance of attacking its master.'
 WHERE slug = 'taut-nippers'
   AND instr(description, 'Rifts Dimension Book 10') = 0;

-- Serpent Beast.

UPDATE creatures
   SET attributes = '{"IQ":"1D6+5","ME":"1D6+6","MA":"1D6","PS":"2D6+16","PP":"1D6+16","PE":"2D6+16","PB":"1D6","Spd":"3D6+6"}'
 WHERE slug = 'taut-serpent-beasts'
   AND attributes = '{"IQ":"1D4+5","ME":"1D6+6","MA":"1D6","PS":"2D6+16","PP":"1D6+16","PE":"2D6+16","PB":"1D6","Spd":"3D6+6"}';

UPDATE creatures
   SET pools_note = replace(pools_note, 'In S.D.C. settings: hit points 1D4+40,',
         'In S.D.C. settings: hit points 1D4x10+40 (Rifts Dimension Book 10: Hades p.109; Conversion Book One printed 1D4+40),')
       || '. I.Q. 1D6+5, high animal intelligence, per Hades p.109; Conversion Book One printed 1D4+5.'
 WHERE slug = 'taut-serpent-beasts'
   AND instr(pools_note, 'In S.D.C. settings: hit points 1D4+40,') > 0;

UPDATE creatures
   SET bonuses_note = '+4 initiative, +2 on Perception Rolls, +4 strike/parry/dodge, +1 to disarm, +2 save vs magic, impervious to poison, +10 save vs Horror Factor (Rifts Dimension Book 10: Hades p.109 adds the Perception and disarm bonuses).'
 WHERE slug = 'taut-serpent-beasts'
   AND bonuses_note = '+4 initiative, +4 strike/parry/dodge, +2 save vs magic, impervious to poison, +10 save vs Horror Factor.';

UPDATE creatures
   SET natural_abilities = replace(natural_abilities, 'tracks by smell 85%,',
         'recognizes a familiar scent 90% and smells blood two miles (3.2 km) away 90% (Rifts Dimension Book 10: Hades p.109), tracks by smell 85%,')
 WHERE slug = 'taut-serpent-beasts'
   AND instr(natural_abilities, 'tracks by smell 85%,') > 0
   AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Anywhere in Hades, but most common in the South, per Rifts Dimension Book 10: Hades p.110. Conversion Book One printed uncommon worldwide via summoning, adapting to any climate except cold.'
 WHERE slug = 'taut-serpent-beasts'
   AND habitat = 'Uncommon worldwide via summoning; adapts to any climate except cold';

UPDATE creatures
   SET description = description || ' Hades (Rifts Dimension Book 10 p.109-110): rarely more than one or two are encountered; worthless dead, but alive one sells for 200-400 Modeus coins or 20,000-40,000 credits (50% more trained) to slavers, nobles and evil mages as watchdogs, pit monsters or gladiators.'
 WHERE slug = 'taut-serpent-beasts'
   AND instr(description, 'Rifts Dimension Book 10') = 0;

UPDATE stat_attacks
   SET note = note || '; save vs non-lethal poison, 16 or better, each time bitten (Rifts Dimension Book 10: Hades p.110)'
 WHERE owner_kind = 'creature' AND owner_slug = 'taut-serpent-beasts' AND name = 'Nipping Bite'
   AND instr(note, 'Rifts Dimension Book 10') = 0;

-- Tri-Fang.

UPDATE creatures
   SET habitat = 'Anywhere in Hades; dislikes cold, per Rifts Dimension Book 10: Hades p.111. Conversion Book One printed infrequent worldwide via summoning, surviving any climate except cold.'
 WHERE slug = 'taut-tri-fang'
   AND habitat = 'Infrequent worldwide via summoning; survives any climate except cold';

UPDATE creatures
   SET description = description || ' Hades (Rifts Dimension Book 10 p.111): worth 1000 credits for alchemical purposes, specifically its acid and teeth.'
 WHERE slug = 'taut-tri-fang'
   AND instr(description, 'Rifts Dimension Book 10') = 0;

-- Tomb Worm.

UPDATE creatures
   SET attributes = '{"IQ":"1D4","ME":"1D6","MA":"1D6","PS":"1D6","PP":"1D6","PE":"2D6+12","PB":"1D6","Spd":"2D6"}',
       pools_note = pools_note || '. I.Q. 1D4, extremely low animal intelligence, and a Supernatural P.S., per Rifts Dimension Book 10: Hades p.111; Conversion Book One printed no I.Q.'
 WHERE slug = 'taut-tomb-worms'
   AND attributes = '{"ME":"1D6","MA":"1D6","PS":"1D6","PP":"1D6","PE":"2D6+12","PB":"1D6","Spd":"2D6"}'
   AND instr(pools_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Anywhere in Hades, especially burial places, ruins, caves and tunnel networks, per Rifts Dimension Book 10: Hades p.112. Conversion Book One printed burial places and ruins worldwide.'
 WHERE slug = 'taut-tomb-worms'
   AND habitat = 'Burial places and ruins worldwide';

UPDATE creatures
   SET allies = 'None per se (Rifts Dimension Book 10: Hades p.112)'
 WHERE slug = 'taut-tomb-worms' AND allies IS NULL;

UPDATE creatures
   SET description = description || ' Hades (Rifts Dimension Book 10 p.111-112): a ruin holds a swarm of 1D6+1, and crypts, sewers and other places with plenty of food 3D6+3 or more; a pack of 4D4 or more is especially aggressive; they breed only when food is plentiful, 1D4 young a litter, maturing within a year and doing half damage until then; without carrion they prey on rodents and other small animals.'
 WHERE slug = 'taut-tomb-worms'
   AND instr(description, 'Rifts Dimension Book 10') = 0;

-- Read-backs.

SELECT 'the six worms keep their Conversion Book One citations and each names Hades' AS assertion, count(*) AS got, 6 AS want
  FROM creatures
 WHERE slug IN ('taut-blow-worms', 'taut-fire-worms', 'taut-nippers', 'taut-serpent-beasts', 'taut-tri-fang', 'taut-tomb-worms')
   AND source_book LIKE 'Rifts Conversion Book One p.%'
   AND instr(habitat, 'Rifts Dimension Book 10: Hades p.') > 0;

SELECT 'the Blow, Serpent and Tomb worms carry this book''s I.Q.' AS assertion, count(*) AS got, 3 AS want
  FROM creatures
 WHERE (slug = 'taut-blow-worms' AND json_extract(attributes, '$.IQ') = '1D4+1' AND weight LIKE '1D6+4 tons%')
    OR (slug = 'taut-serpent-beasts' AND json_extract(attributes, '$.IQ') = '1D6+5' AND instr(pools_note, 'hit points 1D4x10+40') > 0)
    OR (slug = 'taut-tomb-worms' AND json_extract(attributes, '$.IQ') = '1D4' AND allies IS NOT NULL);

SELECT 'each worm carries its Hades prose' AS assertion, count(*) AS got, 6 AS want
  FROM creatures
 WHERE (slug = 'taut-blow-worms' AND instr(natural_abilities, 'unconscious in four melees') > 0)
    OR (slug = 'taut-fire-worms' AND instr(natural_abilities, 'magic fire included') > 0 AND enemies LIKE 'All living beings%')
    OR (slug = 'taut-nippers' AND instr(description, 'usually 2D4 at most') > 0)
    OR (slug = 'taut-serpent-beasts' AND instr(description, '20,000-40,000 credits') > 0 AND instr(bonuses_note, '+1 to disarm') > 0
        AND instr(natural_abilities, 'smells blood two miles') > 0)
    OR (slug = 'taut-tri-fang' AND instr(description, '1000 credits') > 0)
    OR (slug = 'taut-tomb-worms' AND instr(description, '1D4 young a litter') > 0);

SELECT 'the Nippers have four attacks, the bite at 2D4 M.D.' AS assertion, count(*) AS got, 4 AS want
  FROM stat_attacks
 WHERE owner_kind = 'creature' AND owner_slug = 'taut-nippers'
   AND (name <> 'Bite' OR damage = '2D4 M.D.')
   AND name <> 'Tail Whip';

SELECT 'the Serpent Beast bite names its save' AS assertion, count(*) AS got, 1 AS want
  FROM stat_attacks
 WHERE owner_kind = 'creature' AND owner_slug = 'taut-serpent-beasts' AND name = 'Nipping Bite'
   AND instr(note, '16 or better') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~454-hades-taut-worms-fix.sql');
