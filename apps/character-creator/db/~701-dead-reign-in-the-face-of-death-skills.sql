-- In the Face of Death: four skills no game held (Parkour, Zombie Survival Training, Civil Engineer, Metalworking)
-- 4 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~701-dead-reign-in-the-face-of-death-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
--
-- Dead Reign Sourcebook 7: In the Face of Death (2020) prints 8 skills on
-- p.102-109 (cache p103-p110, page_offset 1; folios 102 and 109 confirmed on
-- a 150 dpi render; p110 is welded and was read whole off its render).
-- Diffed against production 2026-12-22 (catalog-diff.mjs --remote --table
-- skills): Parkour, Zombie Survival Training, Civil Engineer and Metalworking
-- matched nothing. Metalworking is NOT Metalwork and Forge (Mystic Russia
-- p.122): that one is a craftsman's forging skill whose percentile grades the
-- quality of the piece and adds weapon and armor bonuses; this one is modern
-- metallurgy, welding and machining with an ordinary success roll.
-- Held, so not written: Skateboard (Expanded) is held as Skateboard, Pilot,
-- 40% +5% (Dead Reign p.194, 214), the same figures this book prints on
-- p.107-108; Lore: Zombies is held as Technical, 30% +5% (Dead Reign p.77),
-- the same figures this book prints on p.108-109. Bicycling (Expanded) and
-- Military Fortification, Defenses and Traps are held skills; their Dead
-- Reign bases are in the script that sorts after this one.
-- Dice bonuses (+1D6 S.D.C., +1D6 Spd) and conditional ones (against zombies
-- only, per move) are in each note: the bonuses column holds unconditional
-- fixed numbers only.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Parkour', 'Physical', 50, NULL, 5, '["dead-reign"]', 'import', 'In the Face of Death p.102-103', 'Non-combat martial art of evasion and pursuit; stacks with Zombie Survival Training and one Hand to Hand skill, bonuses cumulative, or stands alone. Moves at level one: balance (+10%), back and forward flips, handstand, horizontal leap 8 ft (15 ft down to a lower level), leap down 20 ft with a rolling landing, leap onto or over a 3 ft wall (4 ft at level 4), run up a wall 4 ft to an 8 ft top (6 ft and 12 ft at level 5), running cartwheel and somersault, tumble and roll landing, vault 5 ft (6 ft at level 5); most add +1 or +2 to dodge or roll with impact while used. Dodges and evasive moves use no melee attack. While chasing or fleeing, each melee attack but two becomes two non-combat actions. +1D6 S.D.C., +1D6 Spd, +2 on Perception Rolls to judge distances, heights and what will bear the character''s weight. Without any Hand to Hand skill (never with No Hand to Hand Combat): level 1 one attack and 4 non-combat actions, +1 roll with impact, body block 1D6 with 50% knockdown; level 3 +2 non-combat actions, leaping body block or pounce 1D6+1 with 80% knockdown (60% for a child 15 or under); level 6 +2 non-combat actions, +5% to Parkour and Climbing, +1 to the Parkour Perception Roll; level 8 +1 attack, +1 ft leaps, +2 strike with a leaping body block, pounce or vault, 95% knockdown (75% for a child); level 10 +1 non-combat action, +1 dodge, +1 entangle.', NULL, NULL),
  ('Zombie Survival Training', 'Physical', 0, NULL, 0, '["dead-reign"]', 'import', 'In the Face of Death p.103-106', 'No percentage printed: tactics and combat-style moves rolled on 1D20. A supplemental skill like Boxing, not a Hand to Hand skill; stacks with Parkour and one Hand to Hand skill, bonuses cumulative. Moves: body block 1D6 with 50% knockdown; block the bite (+1 parry against a zombie''s grab or bite with a weapon or object); cut loose (1D6+3 damage severs a hand at the wrist, +1 strike at a zombie''s wrist); dance-around, fake-out, go-low and slip-out dodges (+1 dodge for adults, +2 under 5 ft tall, go-low +3 under 4 ft); go up and over; out of sight, out of mind; sweep the leg (+1 strike at a zombie''s ankle or lower leg, 50/50 knockdown); use the environment (+1 dodge through a small opening); wiggle and squirm free (adults 35%, ages 16-20 50%, 15 and under 65%). +1D6 S.D.C., +2 non-combat melee actions to evade and escape, +1 melee attack against zombies only, +3 on Perception Rolls to judge openings, spacing and trajectory.', NULL, NULL),
  ('Civil Engineer', 'Science', 25, NULL, 5, '["dead-reign"]', 'import', 'In the Face of Death p.108', 'Design, build, maintain, repair or sabotage static structures (buildings, bridges, water and sewage networks, dams, roads, railways, runways), with surveying and cartography for construction sites. Roll once to analyze or design, again to build or repair. Requires Mathematics: Advanced, Basic Electronics and Literacy. Includes Masonry at 40% +5% per level; +5% to Carpentry, Military Fortification and any Demolitions skill.', NULL, NULL),
  ('Metalworking', 'Technical', 40, NULL, 5, '["dead-reign"]', 'import', 'In the Face of Death p.109', 'Metallurgy and alloys; soldering, welding and cutting (oxy-acetylene, MIG, TIG, plasma), grinding, pressing, stamping, lathe turning, milling, bending, casting and forging, including hand-forging. Makes metal items from scratch (tools, spear and arrow heads, blades, melee weapons) and repairs metal objects, body armor and vehicle armor. Mathematics: Basic is needed for precision parts and Computer Operation for automated casting, forging and CNC equipment.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 4 skills rows are in' AS assertion, count(*) AS got, 4 AS want
  FROM skills WHERE name IN ('Parkour', 'Zombie Survival Training', 'Civil Engineer', 'Metalworking') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~701-dead-reign-in-the-face-of-death-skills.sql');
