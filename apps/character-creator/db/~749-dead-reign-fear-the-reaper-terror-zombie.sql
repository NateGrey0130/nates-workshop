-- Dead Reign Sourcebook 4: Fear the Reaper - its bestiary and its notable NPCs.
-- 1 creatures (migration 074) and 0 notable NPCs (migration 072),
-- with their attacks in stat_attacks (migration 073).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~749-dead-reign-fear-the-reaper-terror-zombie.sql
--
-- Written by scripts/bestiary-sql.mjs from 1 worker file(s). Every
-- creature row passes creatureFormulaGaps, every value is printable ASCII,
-- and an 8-word shingle check of the prose fields against the book's cached text finds no copied run.
-- Dead Reign Sourcebook 4: Fear the Reaper, its one new zombie: the Terror Zombie (text 47, stat block 47-48; printed 46
-- is its art, where the Contents puts it). Printed page = cache page - 1 (page_offset 1); folios 44 and 48 and the stat
-- block confirmed on renders of cache p045, p048 and p049, whose figures agreed with the text layer. Everything is
-- S.D.C.; no magic or psionics. Production matched neither its name nor its aliases Fused Terrors, Fused Mock Zombie and
-- Bad Company on 2026-12-22 (catalog-diff --remote, 1186 creatures; the nearest, the Fused Zombie of Endless Dead, is
-- the dumb kind this one is contrasted with). Per-location S.D.C. is written by the script that sorts next after this
-- one, into creature_locations.

INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book) VALUES
('terror-zombie', 'Terror Zombie', 'zombie', 'dead-reign', 0, 'Considered Diabolic', '{"IQ":"2D4+4","ME":"1D6+4","MA":"2D4+20","PS":"2D6+18","PP":"1D4+1","PE":"1D6+20","PB":"2D4","Spd":"1D4+4"}', 'PE', '4D6+20', NULL, '2D6', NULL, 'Hit Points equal the P.E. number and are reached only once the Main Body S.D.C. is gone; sdc is the Main Body, and the hands, arms, feet, legs, lower jaws, necks and heads are in creature_locations. Natural A.R. 14 (printed 47-48).', 14, 16, '{"attacks":4,"initiative":1,"strike":2,"parry":2,"dodge":2,"entangle":2,"perception":-5}', 'Four attacks a melee, usually bites and fists, +1 more when enraged or attacking for any reason. +1 on initiative, +2 to strike, parry, dodge and entangle; -5 on Perception Rolls. Its high M.A. serves to win trust or to intimidate, and it lies masterfully. No Power Punch, leap kick, other kicks, body flip or martial arts attacks. The Mock Zombie can use weapons and objects and have the fused ones do the same, usually melee weapons; a gun is possible for the Mock Zombie alone. One joined by an embedded pole or blade may swing it at -3 to strike (printed 48).', 'Climb 25%/10%. Cannot swim, because of the extra bodies and limbs (printed 48).', 'The standard zombie abilities of the Dead Reign RPG, not restated on its page. The Mock Zombie controls the others when it wants to, and can follow trails and open doors. Mock head destroyed: the remaining zombies go into a frenzy, +1 to strike and +1D4 to Spd, until they too are destroyed; every head must be destroyed to kill the whole. Vulnerable: insane and in denial, driven to feed on P.P.E., slow, cannot swim, climbs poorly, slowed by severe cold; head shots, decapitation and fire kill it, and fire holds it off at Horror Factor 16. The other half is usually a plain Sloucher, instinctive and easily fooled (printed 47-48).', NULL, NULL, 'A Mock Zombie joined to one or several other zombies, or to parts of them; extra heads, arms and legs vary', NULL, NULL, NULL, NULL, NULL, NULL, 'A Mock Zombie fused to one or more zombies of any type, by fire, heat, rot or chemicals. A Mock Zombie thinks it is alive and human; the fusion makes that pretense almost impossible and drives it madder. It always feeds, even when it seems harmless. Four behavioural types (printed 47): the Victim believes the attached zombies are the real monster and it is their prisoner, shouting warnings and apologies while leading them to people; the Angry begs survivors to free it, then kills whoever refuses, flees or treats it as a monster; the Multiple Personality names its zombie heads and talks with them, and their imagined voices urge it to cruel or crazy acts; the Killer hates the living and the good-looking, may pose as harmless, and keeps captives for days to torture and disfigure them. Optional insanity table, by percentile or choice (printed 48): 01-25 Best Friends, it admits to the attached zombie, not to being dead, and feeds and tends it, or thinks both are living humans and puts its ways down to a brain injury or shock; 26-50 Get it Off Me!, it runs noisily at survivors wanting the other zombie removed; 51-75 Partial Denial, fairly stable and unaware of the other until someone mentions it, then it panics and pleads or attacks; 76-00 Total Denial, it denies the other exists, dodges the subject or jokes about it, or attacks in a rage. Its other names: Bad Company, Fused Terrors or Fused Mock Zombie (printed 47).', 'Fear the Reaper p.47-48');

INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, range, note, sort) VALUES
('creature', 'terror-zombie', 'Bite', '2D6', 0, NULL, 'No P.S. damage bonus; an untreated wound may infect (printed 48).', 0),
('creature', 'terror-zombie', 'Head Butt', '2D4', 0, NULL, 'Plus the P.S. damage bonus, if any (printed 48).', 1),
('creature', 'terror-zombie', 'Punch/Claw', '1D6', 0, NULL, 'Plus the P.S. damage bonus, if any (printed 48).', 2),
('creature', 'terror-zombie', 'Kick', '2D4', 0, NULL, 'Plus the P.S. damage bonus, if any (printed 48).', 3),
('creature', 'terror-zombie', 'Grapple and Attack', NULL, 0, NULL, 'Extra arms, hands or heads seize a target, who saves vs grapple on 12 or higher. A held target cannot dodge, only parry or try to break free, and is open to more attacks; the hold ends after 1D4 melee rounds (printed 48).', 4);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 creatures are in' AS assertion, count(*) AS got, 1 AS want
  FROM creatures WHERE slug IN ('terror-zombie');
SELECT 'and 0 of them are playable' AS assertion, count(*) AS got, 0 AS want
  FROM creatures WHERE playable = 1 AND slug IN ('terror-zombie');
SELECT 'the creatures carry 5 attacks' AS assertion, count(*) AS got, 5 AS want
  FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('terror-zombie');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~749-dead-reign-fear-the-reaper-terror-zombie.sql');
