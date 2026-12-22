-- In the Face of Death: the nineteen Masked Lunatic super abilities.
-- 19 super_abilities rows. Dead Reign Sourcebook 7 (2020), printed 132-139
-- (cache p133-p140, page_offset 1).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~755-dead-reign-in-the-face-of-death-super-abilities.sql
--
-- THE ROSTER IS THE BOOK'S OWN: the percentile table on printed 132 lists 19
-- abilities and each has one heading on 132-139. The table's percentile range
-- for each is in its description. All eight folios
-- were confirmed on a 130 dpi render, and the figures were read off it; the
-- text layer agrees with it.
--
-- THREE NAMES ARE PREFIXED. `name` is UNIQUE, and Danger Sense and Lightning
-- Reflexes (Powers Unlimited One p.19, p.34) and Superhuman Strength (Skraypers
-- p.142) are held for different mechanics, so this book's are written
-- `Masked Lunatic: <name>` and the held rows are untouched. The other sixteen
-- are as printed; checked --remote 2026-12-22, none was held.
--
-- TIER IS NULL: the book prints no minor or major. SYSTEM IS dead-reign: these
-- are a deluded survivor's trauma responses, not super powers, so they are not
-- opened to every game as ~405 opened the Heroes Unlimited rows. This file
-- sorts after ~405, which would otherwise clear the tag.
--
-- STAT COLUMNS ARE MOSTLY NULL, AND THAT IS CORRECT: only Berserker Rage and
-- Superhuman Strength print a Duration. Crazed Look's save is its own Horror
-- Factor. A figure that belongs to part of an ability stays in the description.
--
-- The rule on printed 132 for a character with several of these (take the
-- highest of duplicate bonuses; S.D.C., attribute bonuses, attacks per melee,
-- penalties and insanities add up) belongs to the class, as do the 1D4 Deadly
-- Weaknesses on 139-140. Descriptions are facts restated, not the book's text.

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Berserker Rage', NULL, 'import', 'In the Face of Death p.132', 'dead-reign', NULL, '1D6+1 melee rounds, or as long as the character is insulted, abused, attacked or feels under attack', NULL, NULL, 'Masked Lunatic table 01-05%. Blind rage set off by insults, threats or abuse aimed at the character. It cannot be started or stopped at will; it ends when the fight is over or the character is knocked out or subdued for at least 1D4+2 melee rounds. Bonuses, only during the rage: +10 P.S., +2 Spd, the P.S. damage bonus applies to punches, kicks and melee weapons, +1 attack per melee round, +32 S.D.C., no fatigue, impervious to Horror Factor, +20% to save vs coma and death. Penalties during the rage: -4 on Perception Rolls, -2 to dodge, never pulls a punch, -40% on any skill that does not involve fighting; does not recognize faces and may attack friends or bystanders who get in the way; may kill without meaning to. Fights until opponents are beaten, flee or surrender, and afterward remembers little beyond who gave the first insult or attack.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Climbing', NULL, 'import', 'In the Face of Death p.133', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 06-10%. A trained or gifted climber. Skills: Acrobatics (+20%), Parkour (+10%) and Climb/Rappel (+20%). Bonuses: +10 S.D.C.; +1 to strike with leaps, pounces, diving tackles, drops from above and swings on a rope; +2 to strike when diving to push, pull or catch a person or important item out of harm''s way; +2 to roll with impact; +3 on Perception Rolls to gauge distances and the soundness of rock, concrete, flooring and structures. No penalty is printed.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Crazed Look/Wild Eyes', NULL, 'import', 'In the Face of Death p.133', 'dead-reign', NULL, NULL, NULL, 'Horror Factor 15 (16 with Lunatic Yell); the victim must roll higher than the Horror Factor', 'Masked Lunatic table 11-15%. A mad look and threatening body language that frighten people the character threatens or attacks. Bonuses: +12 S.D.C., +1 on initiative, +1 to strike, +2 to damage, +10% to save vs coma and death, +1 to all saving throws including Horror Factor, Horror Factor 15, and an 88% chance to intimidate and scare others. With Lunatic Yell as well, the Horror Factor is 16 and the penalties below are doubled. Reaction of a person who fails to save (roll, or the G.M. or player picks): 01-20% startled, loses initiative and one melee attack; 21-40% scared, answers a question or obeys one or two immediate demands within reason (this is not mind control); 41-60% freezes, loses initiative and one melee attack or two non-combat actions, and cannot parry or dodge the first attack; 61-80% runs for 1D4 melee rounds, and may then return with no penalty and +1 to save vs Horror Factor; 81-00% on edge, -2 on Perception Rolls, -2 on all combat maneuvers and -5% on skills. Penalties to the character while aggressive or violent: -2 on Perception Rolls and -10% on skills; anger, combat, frustration and helplessness trigger it.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Masked Lunatic: Danger Sense', NULL, 'import', 'In the Face of Death p.134', 'dead-reign', NULL, NULL, NULL, NULL, 'Printed as Danger Sense. Masked Lunatic table 16-20%. Not psychic: hyper-alertness that picks up tiny changes in the surroundings and in faces, voices and posture. Chance to recognize, even when concealed: anger or hatred ready to explode 70% +2% per level of experience; anxiety, agitation, desperation or fear 70% +2% per level; a person about to attack or bolt 70% +2% per level; deception 60% +2% per level; disgust and contempt 60% +2% per level; guilt 60% +2% per level; sincerity 60% +2% per level. Bonuses: +2 on all Perception Rolls, +1 on initiative, +1 to parry and dodge, +2 to disarm and entangle, +2 to pull punch. Anyone trying to intimidate, interrogate or seduce the character is -30% on the skill roll, and the character can usually tell a bluff from a serious threat. Penalties: -30% to read intelligent zombies such as Mock Zombies and Thinkers, -40% to read people whose faces are partly or fully covered; mildly paranoid, and distrusts strangers and cultists.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Fearless', NULL, 'import', 'In the Face of Death p.134-135', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 21-25%. Unafraid of danger, zombies or wicked people, except for 1D4 phobias, which are probably the character''s Deadly Weaknesses. Bonuses: +1 on all Perception Rolls, impervious to fear and Horror Factor, no penalties from terror, stress, being under fire or facing death, and +5% on all skills in a crisis. Penalty: likely hides a death wish, held in check only by other people''s need for help; constant guilt over something done or not done, nightmares, and a readiness to take crazy chances.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Fighting', NULL, 'import', 'In the Face of Death p.135', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 26-30%. Loves martial combat and fair play, and hates bullies, tyrants and slavers. Bonuses: +2 P.S., +2 P.E., +12 S.D.C., +1 attack per melee round, +2 to damage, +1 to pull punch. Skills: Hand to Hand: Martial Arts (replaces any lesser hand to hand skill), Kick Boxing and Wrestling. Penalty: overconfident; quick to accept challenges, often fights when outnumbered or outmatched, and finds it hard to walk away from bullying or injustice even when discretion is called for. Those humiliated are likely to come back for revenge.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Human Insect', NULL, 'import', 'In the Face of Death p.135', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 31-35%. Believes he has the powers of a spider or insect; prowls and hides in high, dark places and attacks from above by surprise. Skills: Hand to Hand: Expert, Acrobatics (+20%), Climb (+40%), Parkour, Prowl (+10%) and Rope Works (+15%). Has no fear of heights and can run along a ledge, narrow beam or wall top at full speed without slipping or falling. Penalties: has trouble relating to people, especially children and families, is uncomfortable with affection and distrusts most people; likes bugs and may eat them (optional).');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Masked Lunatic: Lightning Reflexes', NULL, 'import', 'In the Face of Death p.135', 'dead-reign', NULL, NULL, NULL, NULL, 'Printed as Lightning Reflexes. Masked Lunatic table 36-40%. Fast reactions and fast hands; many favor thrown weapons. Bonuses: +1 on initiative and an automatic dodge (dodging uses no melee attack). Skills: W.P. Targeting, and Parkour or Zombie Survival Training (pick one). +5% on skills that need a delicate touch, fast reactions or dexterity: Bicycle, Climb, Cook, Demolitions (all), Escape Artist, Firefighting, Juggling, Palming, Pick Locks, Pick Pockets, Basic Mechanics, Rope Works, Safecracking, Sign Language and Skateboard. Lightning Quick Redo: once per melee round, reroll one failed strike, parry or dodge right after the roll and keep the best result; it uses one melee attack and is not possible when none remain. Penalties: craves action, wanders off and takes risks; -2 on Perception Rolls and -10% on skills when bored or made to do something unwanted.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Lunatic Yell', NULL, 'import', 'In the Face of Death p.135-136', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 41-45%. A maniacal yell, howl, growl or laugh that seems to come from nowhere and unnerves people. The noise attracts zombies unless it is found and stopped, which the character may use to draw them onto enemies. Bonuses: +1 on initiative, +1 to strike, +1 to save vs Horror Factor. Opponents facing it: -2 on Perception Rolls, -1 on all combat maneuvers (initiative, strike, parry, dodge and so on) and -10% on skills; anyone trying to intimidate, interrogate or seduce the character is -20% on the skill. With Crazed Look/Wild Eyes, that ability''s Horror Factor becomes 16 and its penalties double (p.133). Penalties: aggressive and bold; takes dangerous chances against heavy odds and risks death to protect others.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Mind Reading (not really)', NULL, 'import', 'In the Face of Death p.136', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 46-50%, subtitled Psychological Warfare. No real mind reading: close observation, guesswork and leading questions, true or false, used up close or called from the shadows to rattle people, sow distrust in a group and distract it while allies act. Bonuses: +8 S.D.C., +2 I.Q., +2 M.E., +8 M.A.; convincing and seemingly sincere; a great memory for names, faces and personal details; hides his own nerves, fear and anger; calm under pressure (skill penalties halved); +2 on all Perception Rolls, but +4 to recognize what upsets, frightens, angers or bothers people. Penalties: arrogant and condescending, does not know when to stop provoking people, and can bring trouble on himself and his teammates; despises bullies, tyrants, slavers and thugs, with a soft spot for heroes, idealists, underdogs and children.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Mind Over Matter Resistance to Pain', NULL, 'import', 'In the Face of Death p.136-137', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 51-55%. The character can detach from physical and emotional sensation in a calm trance, usually when bound or helpless and under attack. Interrogators using threats, seduction, noise, heat, cold, pain or torture are -40% on the skill roll. Bonuses: 1D4+1 extra minutes of air, +1 to save vs poison and disease, +15% to save vs coma and death, and heals an extra 1D6 Hit Points or S.D.C. per 24 hours in which at least six hours are spent in the trance. Pushed Beyond the Limit (special): knowingly fights on without penalty until 12 Hit Points below zero, losing one Hit Point per melee round while below zero; at -12, or on taking more damage from an attacker, collapses into a coma. The character dies unless treated within 12 minutes, and must then save vs coma and death or die. On a success, cannot stand and needs bed rest for 1D6 days, then is at half physical attributes, bonuses and skills and should rest another 1D6+2 days. Penalties: in the trance the character is only vaguely aware of events and cannot speak, fight, use skills or act; the trance can be ended at will.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Resistant to Mind Control & Drugs', NULL, 'import', 'In the Face of Death p.137', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 56-60%. Hard to intimidate, trick, seduce, sedate or brainwash, even with torture, drugs or deprivation. Bonuses: attempts to intimidate, interrogate or seduce the character are -40%; +5% to save vs coma and death; +3 to save vs poison and drugs, and their damage, effects, penalties and duration are half even on a failed save. In other game settings, also +3 to save vs psionics and mind control, with half effect on a failed save. Penalties: the effects, healing, bonuses and duration of helpful drugs are also half; dislikes and distrusts doctors and healthcare workers.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Reversible Amnesia', NULL, 'import', 'In the Face of Death p.137', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 61-65%. Under interrogation, imprisonment, beatings, torture or extreme life and death stress, the character forgets everything about himself and those he associates with, and so cannot be made to reveal any of it. Bonuses: impervious to Interrogation, Seduction and torture. While it lasts: skills come only as reflexes at -20%, and -1 melee attack or two non-combat actions per melee round. Penalties: frightened and confused throughout, and captors who do not believe the amnesia may go on punishing him. Memory returns among people he knows, in a safe place such as home or hideout, or among kind people who remind him of them; it may also pass once danger is gone and he has felt safe for at least 3D6 hours. 01-60% chance of not remembering where he was held or by whom until he meets that person again.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Run Fast', NULL, 'import', 'In the Face of Death p.137', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 66-70%. Loves to run and is very fast. Bonuses: +10 S.D.C., +2 P.E., +1D6+5 Spd; runs at half speed for one hour per 4 points of P.E. and at full speed for one minute per 2 points of P.E. Three skills, one from each pair: Parkour or Escape Artist (+20%); Physical Labor or Swim (+10%); Skateboard or Land Navigation (+20%). Penalties: when bored or cooped up, -2 on Perception Rolls and initiative and -5% on skills. If confined for more than 1D4+3 days, falls into a deep depression with skills, attacks per melee round and all bonuses halved; recovers fully within 1D6+2 hours of being freed and able to run.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Signature Melee Weapon', NULL, 'import', 'In the Face of Death p.137-138', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 71-78%. Pick one category of melee weapon, such as Blunt (all clubbing weapons) or Sword (all swords); the player or G.M. may narrow it to a specific type. May be taken twice for two different categories, each counting as one of the character''s super abilities; those who take it do not usually also take a Signature Modern Weapon, but may. Bonuses with that type of weapon, whatever the training and in addition to any W.P.: +2 to damage, +1 to strike, parry and disarm, W.P. Paired Weapons, and expert at cleaning, maintaining and repairing it. Penalties when without the signature weapon: -1 melee attack, -2 on all combat maneuvers and bonuses (initiative, strike, parry, dodge, disarm and so on), Spd reduced by 10%, and -20% on all skill rolls.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Signature Modern Weapon (Gun)', NULL, 'import', 'In the Face of Death p.138', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 79-85%. Pick one category: bow weapons (all bows and crossbows), handguns, rifles (commercial hunting rifles), shotguns (hunting and commercial), submachine-guns, or heavy military weapons (assault rifles and shotguns, submachine-guns, machine-guns, grenade and rocket launchers, portable mortars and military attachments); the player or G.M. may narrow it to one model or maker. No more than two categories, each counting as one of the character''s super abilities; those who take it do not usually also take a Signature Melee Weapon, but may. Bonuses with that type of weapon, whatever the training and in addition to any W.P.: +1 melee attack, +1 to strike, W.P. Trick Shooting, and expert at cleaning, maintaining and repairing it (for bows, also making and repairing arrows and bolts). Penalties when without the signature weapon: -1 melee attack, -2 on all combat maneuvers and bonuses (initiative, strike, parry, dodge, disarm and so on), Spd reduced by 10%, and -20% on all skill rolls.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Stealth', NULL, 'import', 'In the Face of Death p.138', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 86-90%. Moves silently, even in a crowd. Skills: Escape Artist (+20%), Prowl (+30%) and Tailing (+30%). Penalties: slips away and reappears without warning, which annoys or startles people and can provoke a harsh reaction; secretive, slow to trust, and believes in one or more conspiracy theories.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Masked Lunatic: Superhuman Strength', NULL, 'import', 'In the Face of Death p.139', 'dead-reign', NULL, '1D6+3 melee rounds per occurrence', NULL, NULL, 'Printed as Superhuman Strength. Masked Lunatic table 91-95%. Adrenaline and strong emotion briefly boost P.S. when the character is truly enraged, afraid for himself or others, or in a high stress or life and death situation. Bonuses for the duration: +10 S.D.C., +12 P.S., and the P.S. damage bonus applies to punches, kicks and melee weapons, along with any lifting and carrying bonuses. Penalty: cannot be summoned at will.');

INSERT OR IGNORE INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
VALUES ('Zombie Imposter', NULL, 'import', 'In the Face of Death p.139', 'dead-reign', NULL, NULL, NULL, NULL, 'Masked Lunatic table 96-00%. The character is a Half-Living or something close to one, with the usual Half-Living abilities and bonuses (Dead Reign p.70), but cannot command or control zombies. Moves among zombies freely at full speed without being noticed, followed or attacked, except by Mock Zombies; can usually take an item off a zombie''s person or from its pocket, and a weapon or item from its hand (75% chance). Zombies attack only if a Death Priest or another with influence over them commands it, or if the character attacks first, and then only until the attack stops. Skills: Impersonation (zombies only, +25%), Undercover Ops (among mobs of zombies only, +20%) and Lore: Zombies (+10%, printed as Zombie Lore). Penalties: looks more dead than most Half-Living, -2 M.A. and P.B. reduced by half; feared, shunned and slowly trusted, may be mistaken for a zombie and attacked by the living, and tends to avoid people.');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 19 Masked Lunatic super abilities are in' AS assertion, count(*) AS got, 19 AS want
  FROM super_abilities
 WHERE source_book LIKE 'In the Face of Death p.%'
   AND name IN ('Berserker Rage', 'Climbing', 'Crazed Look/Wild Eyes', 'Masked Lunatic: Danger Sense',
                'Fearless', 'Fighting', 'Human Insect', 'Masked Lunatic: Lightning Reflexes',
                'Lunatic Yell', 'Mind Reading (not really)', 'Mind Over Matter Resistance to Pain',
                'Resistant to Mind Control & Drugs', 'Reversible Amnesia', 'Run Fast',
                'Signature Melee Weapon', 'Signature Modern Weapon (Gun)', 'Stealth',
                'Masked Lunatic: Superhuman Strength', 'Zombie Imposter');

SELECT 'every one is a Dead Reign row with no tier' AS assertion, count(*) AS got, 19 AS want
  FROM super_abilities
 WHERE source_book LIKE 'In the Face of Death p.%' AND system = 'dead-reign' AND tier IS NULL;

SELECT 'the three held names still cite their own books' AS assertion, count(*) AS got, 3 AS want
  FROM super_abilities
 WHERE name IN ('Danger Sense', 'Lightning Reflexes', 'Superhuman Strength')
   AND source_book NOT LIKE 'In the Face of Death%';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~755-dead-reign-in-the-face-of-death-super-abilities.sql');
