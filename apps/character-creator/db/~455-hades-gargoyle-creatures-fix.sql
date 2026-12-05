-- Rifts Dimension Book 10: Hades - Pits of Hell: the five held Rifts gargoyle
-- creature rows (gargoylite-triax, gargoyle-triax, gurgoyle-triax,
-- gargoyle-mage-triax, gargoyle-lord-triax; Rifts World Book 5: Triax and the
-- NGR p.197-202) brought to this book's printing (printed 32-40).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~455-hades-gargoyle-creatures-fix.sql
--
-- Standing ruling of 2026-12-03: an entry already held in the same system
-- takes the newest book's figures, the old ones noted in the same field. DB10
-- ruling of 2026-12-03: the held same-system gargoyles update in place where
-- this book differs; the Palladium Fantasy gargoyle creature rows are not
-- touched. Each row keeps its World Book 5 source_book and names this book
-- and page beside each changed figure, as ~453 did for jinn-africa, so
-- neither survey's row count moves. The five gargoyle CLASSES are corrected
-- separately.
--
-- Read off renders of printed 32-40. Where Hades differs, by row:
--   Gargoylite (32-34): alignment percentages; 90-120 lb; S.D.C.-world pools;
--     +4 Perception and three immunities; attacks +1 at levels 4, 8, 12; the
--     tackle knocks down only a foe under 12 ft; six skills added; Hades
--     habitat, allies and enemies (held enemies empty).
--   Gargoyle (34-35): alignment; flying Spd 2D4x10+14 (held +10); wingspan
--     18-24 ft (held 20); P.P.E. 3D6 (held 2D6); I.S.P. adds M.E.;
--     S.D.C.-world pools; +2 strike (held +1) and new disarm, entangle, pull
--     punch bonuses and immunities, and no +4 flight dodge printed; attacks
--     +1 at levels 2, 5, 8, 12, 15; claw is Supernatural P.S. plus 1D6+4 M.D.
--     and the bite 3D6 M.D. (held 2D6); level 1D6+1 (held 1D4); flight,
--     climbing and regrowth figures; skills; habitat, allies, enemies.
--   Gurgoyle (35-37): alignment; Spd 6D6+12 (held 6D6+10); M.D.C.
--     1D4x100+42 (held 1D4x100); S.D.C.-world pools; bonuses as the gargoyle;
--     attacks +1 at levels 3, 7, 9, 13; claw plus 1D6 M.D., tail strike half a
--     punch; level 1D6 (held 1D4); skills; habitat, allies, enemies.
--   Gargoyle Mage (37-38): alignment; M.A. 2D6+6 (held 3D6); 10-19 ft and
--     1200-2000 lb (held 15-20 ft, no weight); P.P.E. adds P.E.; I.S.P. adds
--     M.E. and 6 a level; S.D.C.-world pools, printed twice with different
--     figures, both kept; +2 Perception and immunities; attacks +1 at levels
--     4, 8, 12, 16; fire breath 4D6 M.D. at 90 ft (held 4-24, no unit);
--     languages by magic at 65%; Hades lists no invisibility, teleport, or
--     the four extra psionic powers World Book 5 gives it; skills; habitat,
--     allies, enemies; level 2D4+2.
--   Gargoyle Lord (38-40): alignment; Spd 4D6+10 (held 5D6); flying
--     2D4x10+30 (held +10); 15-20 ft and 1-2 tons (held over two tons); life
--     span 500-800 years (held 300-500); P.P.E. adds P.E.; I.S.P. adds M.E.
--     and 8 a level; S.D.C.-world pools; more bonuses; attacks +1 at levels
--     2, 4, 6, 8, 11, 15; stone form uses rise with level; claw plus 2D6+3,
--     horn butt plus 1D6, bite 4D6 (held 2D6), tackle 3D6 (5D6 in stone) with
--     an 85% knockdown under 30 ft costing two attacks (held 2D6, 75%); five
--     more psionic powers and three of choice; vulnerabilities; skills;
--     habitat, allies, enemies; level 1D6+3 (1D6+5 High Lords).
--
-- Guarded on the held text, so a re-run is a no-op. The tilde number is
-- claimed at merge.

-- Gargoylite.

UPDATE creatures
   SET alignment = 'Most are Anarchist (60%) or Miscreant (20%), but can be any, per Rifts Dimension Book 10: Hades p.33; World Book 5 printed typically anarchist, but can be any.'
 WHERE slug = 'gargoylite-triax' AND alignment = 'Typically anarchist, but can be any.';

UPDATE creatures
   SET weight = '90 to 120 pounds (40.5 to 54 kg), per Rifts Dimension Book 10: Hades p.33; World Book 5 printed 100 pounds (45 kg)'
 WHERE slug = 'gargoylite-triax' AND weight = '100 pounds (45 kg)';

UPDATE creatures
   SET pools_note = replace(pools_note, 'No hit point or S.D.C. pool is printed.',
         'In S.D.C. settings it has 5D6 + P.E. Hit Points, 6D6 S.D.C. and A.R. 13 (Rifts Dimension Book 10: Hades p.33; World Book 5 printed no hit point or S.D.C. pool).')
 WHERE slug = 'gargoylite-triax' AND instr(pools_note, 'No hit point or S.D.C. pool is printed.') > 0;

UPDATE creatures
   SET bonuses_note = bonuses_note || ' Hades (Rifts Dimension Book 10 p.33) adds +4 on Perception Rolls; impervious to toxic gases; heat and fire do half damage, none in stone form; cannot be turned to stone by magic or a Gorgon''s glare. Four attacks per melee, +1 at levels 4, 8 and 12 (World Book 5 printed no progression).'
 WHERE slug = 'gargoylite-triax' AND instr(bonuses_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET skills_note = skills_note || ' Hades (Rifts Dimension Book 10 p.33) adds barter (+20%), gemology (+25%), seduction (+12%), tailing (+10%), Demongogian as native tongue at 95% and literacy in Dragonese/Elven at 90%; W.P. Handguns stands for W.P. Energy Pistol in S.D.C. settings; six secondary skills with no category excluded.'
 WHERE slug = 'gargoylite-triax' AND instr(skills_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Hades (Rifts Dimension Book 10 p.33): in stone form it is impervious even to Mega-Damage heat, fire, lava and acid; its day vision picks out a football-sized target two miles (3.2 km) away.'
 WHERE slug = 'gargoylite-triax' AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere in the Megaverse, per Rifts Dimension Book 10: Hades p.33; World Book 5 printed same as gargoyles.'
 WHERE slug = 'gargoylite-triax' AND habitat = 'Same as gargoyles';

UPDATE creatures
   SET allies = allies || '. Hades (Rifts Dimension Book 10 p.33): serves Gargoyle Mages and Lords and other masters, goes off alone after gems, jewels and magic, and joins mortal adventurers for a share of the spoils, usually cheating and betraying them; its loyalty can be bought.'
 WHERE slug = 'gargoylite-triax' AND instr(allies, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET enemies = 'All minions of Dyval, Imps, Deevils and Devilkins above all as arch-rivals; jealous of the Succubus and Incubus and envious of anyone rich in gems or magic items (Rifts Dimension Book 10: Hades p.33-34; World Book 5 printed none).'
 WHERE slug = 'gargoylite-triax' AND enemies IS NULL;

UPDATE stat_attacks
   SET note = note || '; only against a foe under 12 feet (3.6 m) tall (Rifts Dimension Book 10: Hades p.33)'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoylite-triax' AND name = 'Flying Tackle'
   AND instr(note, 'Rifts Dimension Book 10') = 0;

-- Gargoyle.

UPDATE creatures
   SET alignment = 'Any, but Anarchist (30%), Miscreant (20%), Diabolic (15%) and Aberrant (25%) are typical, per Rifts Dimension Book 10: Hades p.35; World Book 5 printed typically anarchist or evil, but can be any.'
 WHERE slug = 'gargoyle-triax' AND alignment = 'Typically anarchist or evil, but can be any.';

UPDATE creatures
   SET ppe = '3D6',
       pools_note = 'Spd 5D6 is running; flying speed is 2D4x10+14 (Rifts Dimension Book 10: Hades p.35; World Book 5 printed 2D4x10+10). In S.D.C. settings it has 1D6x10 + P.E. Hit Points, 2D4x10 S.D.C. and A.R. 14 (Hades p.35); World Book 5 printed no hit point or S.D.C. pool. P.P.E. 3D6 (Hades p.35; World Book 5 printed 2D6). I.S.P. is 1D4x10 + M.E. (Hades p.35).'
 WHERE slug = 'gargoyle-triax' AND ppe = '2D6' AND instr(pools_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET combat = '{"attacks":5,"initiative":2,"strike":2,"parry":2,"dodge":2}',
       bonuses_note = 'In addition to attribute and skill bonuses: +2 initiative, +2 strike, parry and dodge, +1 to disarm and entangle, +4 to pull punch, +1 save vs psionic attacks, +10 save vs horror factor; impervious to fire and heat, though magic fire does full damage; cold does half damage; impervious to disease, toxic gases and most non-magical poisons and toxins. Five attacks per melee, +1 at levels 2, 5, 8, 12 and 15. (Rifts Dimension Book 10: Hades p.35. World Book 5 printed +1 strike, +4 dodge while in flight, no progression, and a full strength claw of 4D6 M.D. at a P.S. of 31 or higher.)'
 WHERE slug = 'gargoyle-triax'
   AND combat = '{"attacks":5,"initiative":2,"strike":1,"parry":2,"dodge":2}';

UPDATE creatures
   SET skills_note = skills_note || ' Hades (Rifts Dimension Book 10 p.35) prints the warrior list as barter (+12%), climb 95/90%, detect ambush (+10%), detect concealment (+10%), first aid (+5%), horsemanship: exotic 60/50%, hunting, land navigation (+30%), Demongogian as native tongue, Dragonese/Elven and Gobblely (+20%) and two other languages (+10%), prowl (+10%), recognize weapon quality (+20%), swim (-10%), track people (+10%), wilderness survival (+15%), W.P. pole arm, spear, sword and chain, one energy weapon and two more of choice, and six secondary skills; it drops intelligence and the Gargoyle language. NPCs are level 1D6+1.'
 WHERE slug = 'gargoyle-triax' AND instr(skills_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Hades (Rifts Dimension Book 10 p.35): flies to 15,000 feet (4572 m), glides silently (+10% to Prowl), hovers, and power dives (three melee attacks, +3 to strike, Power Punch damage +10 M.D.); nightvision 3000 feet (914 m); the tail can strike or trip; climbs rocky slopes at half running Spd, runs narrow ledges at two-thirds and scales sheer walls at half speed; regrows an ear, horn, tail, finger, hand or foot in 48 hours and an arm, leg, eye, tongue or jaw in 96. Cybernetics and bionics are not possible.'
 WHERE slug = 'gargoyle-triax' AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET size = '10 to 20 feet tall (3D4+7 ft, 3 to 6.1 m); wingspan 18 to 24 feet (5.5 to 7.3 m), per Rifts Dimension Book 10: Hades p.35. World Book 5 printed a 20 ft (6 m) wingspan, and its size chart gives a typical gargoyle 15 feet.'
 WHERE slug = 'gargoyle-triax' AND instr(size, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere in the Megaverse, preferring mountains, canyons and forests, per Rifts Dimension Book 10: Hades p.35. World Book 5 printed common in Europe and China, particularly Spain, France, Italy, Austria, Germany, Poland, Romania and Russia, favoring mountains, forests and hills.'
 WHERE slug = 'gargoyle-triax' AND instr(habitat, 'Common in Europe and China') = 1;

UPDATE creatures
   SET allies = allies || ' Hades (Rifts Dimension Book 10 p.35): serves Gargoyle Lords, Mages and the Lords of Hades, and other supernatural beings, dark gods, Shifters and Summoners; the Splugorth employ a few million; gargoyles fought for Tolkeen in the Coalition War; always loyal to its tribe or flock.'
 WHERE slug = 'gargoyle-triax' AND instr(allies, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET enemies = enemies || '. Hades (Rifts Dimension Book 10 p.35): hates vampires, sees the Brodkil as rivals, detests most minions of Dyval, especially Devilkins, Dire Harpies and Beasts, and dislikes those who use magic and words rather than fists.'
 WHERE slug = 'gargoyle-triax' AND instr(enemies, 'Rifts Dimension Book 10') = 0;

UPDATE stat_attacks
   SET damage = '3D6',
       note = 'Rifts Dimension Book 10: Hades p.35; World Book 5 printed 2D6 M.D.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-triax' AND name = 'Bite' AND damage = '2D6';

UPDATE stat_attacks
   SET note = note || '. Hades (Rifts Dimension Book 10 p.35): a claw strike does Supernatural P.S. damage plus 1D6+4 M.D.; a tail strike does a punch''s damage and counts as one attack.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-triax' AND name = 'Full Strength Claw/Punch or Kick'
   AND instr(note, 'Rifts Dimension Book 10') = 0;

-- Gurgoyle.

UPDATE creatures
   SET alignment = 'Any, but Anarchist (30%), Miscreant (20%), Diabolic (15%) and Aberrant (25%) are typical, per Rifts Dimension Book 10: Hades p.36; World Book 5 printed typically anarchist or evil, but can be any.'
 WHERE slug = 'gurgoyle-triax' AND alignment = 'Typically anarchist or evil, but can be any.';

UPDATE creatures
   SET attributes = '{"IQ":"2D6","ME":"3D6","MA":"2D6","PS":"2D6+24","PP":"2D6+18","PE":"2D6+18","PB":"2D6","Spd":"6D6+12"}',
       mdc = '1D4x100+42',
       pools_note = 'Spd 6D6+12 is running (Rifts Dimension Book 10: Hades p.36; World Book 5 printed 6D6+10); the gurgoyle is wingless and has no flying speed. M.D.C. 1D4x100+42 (Hades p.36; World Book 5 printed 1D4x100). In S.D.C. settings it has 1D6x10 + P.E. Hit Points, 1D6x10+40 S.D.C. and A.R. 12 (Hades p.36); World Book 5 printed no hit point or S.D.C. pool. I.S.P. is 1D4x10 + M.E. (Hades p.36).'
 WHERE slug = 'gurgoyle-triax' AND mdc = '1D4x100'
   AND attributes = '{"IQ":"2D6","ME":"3D6","MA":"2D6","PS":"2D6+24","PP":"2D6+18","PE":"2D6+18","PB":"2D6","Spd":"6D6+10"}';

UPDATE creatures
   SET combat = '{"attacks":5,"initiative":2,"strike":2,"parry":2,"dodge":2}',
       bonuses_note = 'In addition to attribute and skill bonuses: +2 initiative, +2 strike, parry and dodge, +1 to disarm and entangle, +4 to pull punch, +1 save vs psionic attacks, +10 save vs horror factor; impervious to fire and heat, though magic fire does full damage; cold does half damage; impervious to disease and most non-magical poisons and toxins. Five attacks per melee, +1 at levels 3, 7, 9 and 13. (Rifts Dimension Book 10: Hades p.36. World Book 5 printed +1 strike, no progression, and a full strength claw of 4D6 M.D. at a P.S. of 31 or higher.)'
 WHERE slug = 'gurgoyle-triax'
   AND combat = '{"attacks":5,"initiative":2,"strike":1,"parry":2,"dodge":2}';

UPDATE creatures
   SET skills_note = skills_note || ' Hades (Rifts Dimension Book 10 p.36) prints the warrior list as barter (+12%), climb 98/95%, detect ambush (+10%), detect concealment (+10%), first aid (+5%), forced march, horsemanship: exotic animals 70/50%, hunting, Demongogian as native tongue, Dragonese/Elven and Gobblely (+20%) and two other languages (+10%), prowl (+10%), recognize weapon quality (+20%), swim (+10%), track people (+10%), wilderness survival (+15%), W.P. sword, pole arm and spear, one energy weapon and two more of choice, and six secondary skills; it drops escape artist, intelligence and the Gargoyle language. NPCs are level 1D6.'
 WHERE slug = 'gurgoyle-triax' AND instr(skills_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Hades (Rifts Dimension Book 10 p.36): nightvision 2000 feet (610 m); the tail can strike or trip; leaps 40 feet (12.2 m) high or across; climbs rocky slopes at full Spd, runs narrow ledges at two-thirds and scales sheer walls at half speed; regrows an ear, horn, tail, finger, hand or foot in 48 hours and an arm, leg, eye, tongue or jaw in 96. Cybernetics and bionics are not possible.'
 WHERE slug = 'gurgoyle-triax' AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere in the Megaverse, preferring mountains, canyons and subterranean places, per Rifts Dimension Book 10: Hades p.36. World Book 5 printed common in Europe and China, particularly Spain, France, Italy, Austria, Germany, Poland, Romania and Russia.'
 WHERE slug = 'gurgoyle-triax' AND habitat = 'Common in Europe and China, particularly Spain, France, Italy, Austria, Germany, Poland, Romania and Russia';

UPDATE creatures
   SET allies = allies || ' Hades (Rifts Dimension Book 10 p.36-37): serves Gargoyle Mages and Lords and other masters in need of foot soldiers, mortal warlords included; the Splugorth employ a few million; gurgoyles fought in the Siege on Tolkeen; always loyal to its tribe or flock.'
 WHERE slug = 'gurgoyle-triax' AND instr(allies, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET enemies = enemies || '. Hades (Rifts Dimension Book 10 p.37): hates vampires, sees the Brodkil as rivals, detests most minions of Dyval, especially Deevils, Devilkins and Gorgons, and dislikes those who use magic and words rather than fists.'
 WHERE slug = 'gurgoyle-triax' AND instr(enemies, 'Rifts Dimension Book 10') = 0;

UPDATE stat_attacks
   SET note = note || '. Hades (Rifts Dimension Book 10 p.36): a claw strike does Supernatural P.S. damage plus 1D6 M.D.; a tail strike does half a punch''s damage.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gurgoyle-triax' AND name = 'Full Strength Claw/Punch or Kick'
   AND instr(note, 'Rifts Dimension Book 10') = 0;

-- Gargoyle Mage.

UPDATE creatures
   SET alignment = 'Any, but usually Anarchist (30%), Aberrant (30%), Miscreant (25%) or Diabolic (10%), per Rifts Dimension Book 10: Hades p.37; World Book 5 printed any, but usually anarchist or evil.'
 WHERE slug = 'gargoyle-mage-triax' AND alignment = 'Any, but usually anarchist or evil.';

UPDATE creatures
   SET attributes = '{"IQ":"2D6+6","ME":"3D6+3","MA":"2D6+6","PS":"2D6+18","PP":"2D6+18","PE":"2D6+18","PB":"2D6","Spd":"5D6"}',
       pools_note = 'Spd 5D6 is running; flying speed is 2D4x10+10. M.A. 2D6+6 (Rifts Dimension Book 10: Hades p.37; World Book 5 printed 3D6). P.P.E. is 3D6x10 + P.E. plus 2D6 per level of experience (Hades p.37; World Book 5 printed no P.E.). I.S.P. is 1D6x10 + M.E. plus 6 per level (Hades p.38). In S.D.C. settings Hades prints two different pools for it on the same page: 1D4x10+40 + P.E. Hit Points and 2D4x10 S.D.C., and later 1D4x100 Hit Points and 3D6x10+120 S.D.C., both with A.R. 14 (p.37); World Book 5 printed no hit point or S.D.C. pool.'
 WHERE slug = 'gargoyle-mage-triax'
   AND attributes = '{"IQ":"2D6+6","ME":"3D6+3","MA":"3D6","PS":"2D6+18","PP":"2D6+18","PE":"2D6+18","PB":"2D6","Spd":"5D6"}';

UPDATE creatures
   SET size = '10 to 19 feet tall (3D4+7 ft, 3 to 5.8 m), wingspan 18 to 24 feet (5.5 to 7.3 m), per Rifts Dimension Book 10: Hades p.37; World Book 5 printed 15 to 20 feet tall (4.6 to 6 m)',
       weight = '1200 to 2000 pounds (540 to 900 kg), per Rifts Dimension Book 10: Hades p.37'
 WHERE slug = 'gargoyle-mage-triax' AND size = '15 to 20 feet tall (4.6 to 6 m)' AND weight IS NULL;

UPDATE creatures
   SET bonuses_note = bonuses_note || ' Hades (Rifts Dimension Book 10 p.38) adds +2 on Perception Rolls; impervious to heat and fire, magic fire doing half damage; impervious to disease and toxic gases. Five physical attacks, +1 at levels 4, 8, 12 and 16 (World Book 5 printed no progression).'
 WHERE slug = 'gargoyle-mage-triax' AND instr(bonuses_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET skills_note = skills_note || ' Hades (Rifts Dimension Book 10 p.37-38) prints the warlock and scholar list as astronomy (+10%), climb 95/90%, first aid (+10%), intelligence (+12%), land navigation (+18%), every language by magic at 65%, literacy in Demongogian (+20%) and Dragonese/Elven (+10%), lore: demons and monsters (+20%), lore: magic (+15%) and two lores of choice (+10%), basic math (+30%), advanced math (+15%), prowl (+10%), research (+15%), streetwise (+10%), swim (-10%), track people (+5%), wilderness survival (+10%), W.P. pole arm or staff and one W.P. of choice, and twelve secondary skills. NPCs are level 2D4+2.'
 WHERE slug = 'gargoyle-mage-triax' AND instr(skills_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Hades (Rifts Dimension Book 10 p.37) gives it the gargoyle''s abilities plus every language by magic at 65% and fire breath, and names no invisibility, teleport or stone form. Cybernetics and bionics are not possible.'
 WHERE slug = 'gargoyle-mage-triax' AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET psionics = psionics || ' Hades (Rifts Dimension Book 10 p.38) lists meditation, mind block, presence sense, sense magic, telepathy, resist hunger, resist fatigue and resist thirst only, without sense evil, detect psionics, healing touch or exorcism.'
 WHERE slug = 'gargoyle-mage-triax' AND instr(psionics, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere in the Megaverse, preferring mountains, canyons and forests, per Rifts Dimension Book 10: Hades p.38. World Book 5 printed same as the gargoyle, some leaving the flock to rule small kingdoms of non-gargoyles.'
 WHERE slug = 'gargoyle-mage-triax' AND habitat = 'Same as the gargoyle; some leave the flock to rule small kingdoms of non-gargoyles';

UPDATE creatures
   SET allies = allies || '. Hades (Rifts Dimension Book 10 p.38): answers to Gargoyle Lords and serves Demon Lords, dark gods, Shifters, Summoners and other powerful beings, humans included, but is out for itself and the most likely gargoyle to leave the flock for a power base of its own.',
       enemies = enemies || '. Hades (Rifts Dimension Book 10 p.38): hates vampires and detests most minions of Dyval, especially Deevils, Devilkins, Beasts and Serpents.'
 WHERE slug = 'gargoyle-mage-triax' AND instr(allies, 'Rifts Dimension Book 10') = 0;

UPDATE stat_attacks
   SET damage = '4D6', is_mega_damage = 1, range = '90 feet (27.4 m)',
       note = 'once per melee, counting as one attack (Rifts Dimension Book 10: Hades p.37). World Book 5 printed only 4-24 damage, with no unit and no range.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-mage-triax' AND name = 'Fire Breath' AND damage = '4-24';

-- Gargoyle Lord.

UPDATE creatures
   SET alignment = 'Any, but usually Anarchist (40%), Aberrant (30%) or Miscreant (20%), per Rifts Dimension Book 10: Hades p.38; World Book 5 printed any, but usually anarchist or evil.'
 WHERE slug = 'gargoyle-lord-triax' AND alignment = 'Any, but usually anarchist or evil.';

UPDATE creatures
   SET attributes = '{"IQ":"2D6+5","ME":"3D6+2","MA":"2D6+3","PS":"2D6+24","PP":"2D6+18","PE":"2D6+18","PB":"2D6+1","Spd":"4D6+10"}',
       pools_note = 'Spd 4D6+10 is running and flying speed is 2D4x10+30 (Rifts Dimension Book 10: Hades p.38; World Book 5 printed 5D6 and 2D4x10+10). Stone metamorphosis adds 200 M.D.C. (200 S.D.C. and A.R. 18 in S.D.C. settings) and 1D6 M.D. to punches and kicks, cuts running speed by one-third and halves flying speed and altitude, for up to six hours; three times per day, +1 at levels 3, 6, 9, 12, 15 and 20 (Hades p.40; World Book 5 printed three times a day). P.P.E. is 6D6 + P.E. and I.S.P. 1D6x10 + M.E. plus 8 per level (Hades p.38, 40). In S.D.C. settings it has 1D6x10+40 + P.E. Hit Points, 3D4x10 S.D.C. and A.R. 14 (Hades p.38); World Book 5 printed no hit point or S.D.C. pool.'
 WHERE slug = 'gargoyle-lord-triax'
   AND attributes = '{"IQ":"2D6+5","ME":"3D6+2","MA":"2D6+3","PS":"2D6+24","PP":"2D6+18","PE":"2D6+18","PB":"2D6+1","Spd":"5D6"}';

UPDATE creatures
   SET size = '15 to 20 feet tall (1D6+14 ft, 4.6 to 6.1 m), per Rifts Dimension Book 10: Hades p.38; World Book 5 printed 15 to 20 feet, its size chart showing a lord at 20',
       weight = '1 to 2 tons, per Rifts Dimension Book 10: Hades p.38; World Book 5 printed over two tons',
       life_span = '500 to 800 years, some as long as a thousand, per Rifts Dimension Book 10: Hades p.38; World Book 5 printed the basic gargoyle''s 300 to 500'
 WHERE slug = 'gargoyle-lord-triax' AND weight = 'Over two tons';

UPDATE creatures
   SET bonuses_note = 'In addition to attribute and skill bonuses: +1 on Perception Rolls, +2 initiative, +3 strike, parry and dodge, +6 dodge while in flight, +5 to pull punch, +2 to roll with impact, +3 on all saving throws, +10 save vs horror factor (horror factor 17 in stone form); impervious to fire and heat, magic fire doing half damage and none in stone form; impervious to disease and toxic gases; cannot be turned to stone by magic or a Gorgon''s glare. Six attacks per melee, +1 at levels 2, 4, 6, 8, 11 and 15. (Rifts Dimension Book 10: Hades p.38, 40. World Book 5 printed no Perception, pull punch or roll bonus, no immunities and no progression.)'
 WHERE slug = 'gargoyle-lord-triax' AND instr(bonuses_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET skills_note = skills_note || ' Hades (Rifts Dimension Book 10 p.40) prints the list as climb 95/90%, detect ambush (+15%), detect concealment (+15%), dowsing (+10%), horsemanship: exotic (+15%), intelligence (+20%), interrogation (+15%), track people (+15%), land navigation (+10%), every language by magic at 60%, literacy in Demongogian (+20%) and Dragonese/Elven (+10%), lore: psychics and psionics (+15%), basic math (+20%), prowl (+10%), public speaking (+20%), seduction (+10%), swim (-10%), wilderness survival (+15%), W.P. sword and whip, one energy weapon and three W.P. of choice, and eight secondary skills. NPC lords are level 1D6+3, High Lords 1D6+5, and a Supreme Lord usually 9th or higher.'
 WHERE slug = 'gargoyle-lord-triax' AND instr(skills_note, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET natural_abilities = natural_abilities || ' Hades (Rifts Dimension Book 10 p.38-40): flies to 25,000 feet (7620 m), glides silently (+10% to Prowl), hovers, and power dives (three melee attacks, +4 to strike, Power Punch damage +10 M.D.); nightvision 4,000 feet (1219 m); understands every language by magic at 60%; the teleport is 100% accurate within line of sight; regrows an ear, horn, tail, finger, hand or foot in 18 hours and an arm, leg, eye, tongue or jaw in 36. Magic holy weapons do double damage, rune and other magic weapons inflict their usual damage, and S.D.C. weapons made of stone do their S.D.C. damage as M.D. (double in S.D.C. settings). Cybernetics and bionics are not possible.'
 WHERE slug = 'gargoyle-lord-triax' AND instr(natural_abilities, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET psionics = psionics || ' Hades (Rifts Dimension Book 10 p.40) adds electrokinesis, intuitive combat, radiate horror factor, remote viewing and see aura, plus three powers of choice from the Physical or Sensitive categories.'
 WHERE slug = 'gargoyle-lord-triax' AND instr(psionics, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET habitat = 'Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere in the Megaverse, preferring mountains, canyons and subterranean places, per Rifts Dimension Book 10: Hades p.40. World Book 5 printed same as the basic gargoyle: Europe and China, favoring mountains, forests and hills.'
 WHERE slug = 'gargoyle-lord-triax' AND habitat = 'Same as the basic gargoyle: Europe and China, favoring mountains, forests and hills';

UPDATE creatures
   SET allies = allies || '. Hades (Rifts Dimension Book 10 p.40): answers to a Demon Lord, Duke or Prince of Hell; serves the Splugorth, dark gods, Shifters, Summoners and other mages; accepts giants, mutant animals and Lesser Demons who accept its lead; commands legions of gargoyles and gurgoyles, scores of gargoylites and mages, and a Supreme Lord a flock of 4D4x100,000.',
       enemies = enemies || '. Hades (Rifts Dimension Book 10 p.40): resents most greater supernatural beings, hates vampires and other Sub-Demons, detests most minions of Dyval, especially Dire Harpies, Beasts, Serpents and Deevil Lords, and dislikes those who use magic and words rather than fists.'
 WHERE slug = 'gargoyle-lord-triax' AND instr(allies, 'Rifts Dimension Book 10') = 0;

UPDATE creatures
   SET occ_note = occ_note || ' Hades (Rifts Dimension Book 10 p.38) also calls the lord Warlord, High Lord and Supreme Lord.'
 WHERE slug = 'gargoyle-lord-triax' AND instr(occ_note, 'Rifts Dimension Book 10') = 0;

UPDATE stat_attacks
   SET damage = '4D6', note = 'Rifts Dimension Book 10: Hades p.40; World Book 5 printed 2D6 M.D.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-lord-triax' AND name = 'Bite' AND damage = '2D6';

UPDATE stat_attacks
   SET damage = '3D6',
       note = 'add 2D6 M.D. in stone form (5D6 M.D.); 01-85% chance of knocking down a foe under 30 feet (9.1 m) tall, who loses two attacks and initiative; counts as two attacks (Rifts Dimension Book 10: Hades p.40). World Book 5 printed 2D6 M.D., a 75% chance and one lost attack.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-lord-triax' AND name = 'Flying Tackle' AND damage = '2D6';

UPDATE stat_attacks
   SET note = 'Hades (Rifts Dimension Book 10 p.40): punch, kick, wing, tail and head butt strikes do Supernatural P.S. damage; World Book 5 printed 3D6 M.D.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-lord-triax' AND name = 'Tail Strike' AND note = '';

UPDATE stat_attacks
   SET note = note || '. Hades (Rifts Dimension Book 10 p.40): a claw strike adds 2D6+3 M.D. to the Supernatural P.S. damage.'
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-lord-triax' AND name = 'Full Strength Claw/Punch'
   AND instr(note, 'Rifts Dimension Book 10') = 0;

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort)
SELECT 'creature', 'gargoyle-lord-triax', 'Horn Butt', 'Supernatural P.S. damage plus 1D6', 1, 'melee',
       'Rifts Dimension Book 10: Hades p.40; not in World Book 5', 7
 WHERE EXISTS (SELECT 1 FROM creatures WHERE slug = 'gargoyle-lord-triax')
   AND NOT EXISTS (SELECT 1 FROM stat_attacks
                    WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-lord-triax' AND name = 'Horn Butt');

-- Read-backs.

SELECT 'the five rows keep their World Book 5 citations and name Hades in alignment and habitat' AS assertion, count(*) AS got, 5 AS want
  FROM creatures
 WHERE slug IN ('gargoylite-triax', 'gargoyle-triax', 'gurgoyle-triax', 'gargoyle-mage-triax', 'gargoyle-lord-triax')
   AND source_book LIKE 'Rifts World Book 5: Triax and the NGR p.%'
   AND instr(alignment, 'Rifts Dimension Book 10: Hades p.') > 0
   AND instr(habitat, 'Rifts Dimension Book 10: Hades p.') > 0;

SELECT 'each row''s pools, bonuses, skills and abilities name Hades' AS assertion, count(*) AS got, 5 AS want
  FROM creatures
 WHERE slug IN ('gargoylite-triax', 'gargoyle-triax', 'gurgoyle-triax', 'gargoyle-mage-triax', 'gargoyle-lord-triax')
   AND instr(pools_note, 'Rifts Dimension Book 10') > 0
   AND instr(bonuses_note, 'Rifts Dimension Book 10') > 0
   AND instr(skills_note, 'Rifts Dimension Book 10') > 0
   AND instr(natural_abilities, 'Rifts Dimension Book 10') > 0
   AND instr(allies, 'Rifts Dimension Book 10') > 0;

SELECT 'the changed figures are this book''s' AS assertion, count(*) AS got, 5 AS want
  FROM creatures
 WHERE (slug = 'gargoylite-triax' AND weight LIKE '90 to 120 pounds%' AND enemies IS NOT NULL)
    OR (slug = 'gargoyle-triax' AND ppe = '3D6' AND json_extract(combat, '$.strike') = 2)
    OR (slug = 'gurgoyle-triax' AND mdc = '1D4x100+42' AND json_extract(attributes, '$.Spd') = '6D6+12')
    OR (slug = 'gargoyle-mage-triax' AND json_extract(attributes, '$.MA') = '2D6+6' AND weight IS NOT NULL)
    OR (slug = 'gargoyle-lord-triax' AND json_extract(attributes, '$.Spd') = '4D6+10' AND life_span LIKE '500 to 800%');

SELECT 'the attacks carry the Hades damage' AS assertion, count(*) AS got, 5 AS want
  FROM stat_attacks
 WHERE owner_kind = 'creature'
   AND ((owner_slug = 'gargoyle-triax' AND name = 'Bite' AND damage = '3D6')
     OR (owner_slug = 'gargoyle-mage-triax' AND name = 'Fire Breath' AND damage = '4D6' AND is_mega_damage = 1)
     OR (owner_slug = 'gargoyle-lord-triax' AND name IN ('Bite', 'Horn Butt') AND instr(note, 'Rifts Dimension Book 10') > 0)
     OR (owner_slug = 'gargoyle-lord-triax' AND name = 'Flying Tackle' AND damage = '3D6'));

SELECT 'the lord now has eight attacks listed' AS assertion, count(*) AS got, 8 AS want
  FROM stat_attacks
 WHERE owner_kind = 'creature' AND owner_slug = 'gargoyle-lord-triax';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~455-hades-gargoyle-creatures-fix.sql');
