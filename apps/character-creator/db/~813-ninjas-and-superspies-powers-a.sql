-- Revised Ninjas & Superspies: the Arts of Invisibility, Atemi Abilities and
-- Body Hardening Exercises (p.114-117, 162)
-- 21 martial_art_powers rows (migration 097), the first of this book's 49.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~813-ninjas-and-superspies-powers-a.sql
--
-- Revised Ninjas & Superspies (1990, slug ninjas-and-superspies). Cache page =
-- printed page + 1; printed 114-117 were read on 140 dpi renders and every
-- figure below comes off them. Dim Mak's cure is read off the text of p.162
-- and the page after it. Production held no martial_art_powers row at all on
-- 2026-12-23. The Rifts Japan wordings inside class special_abilities are
-- another game's text and are not touched.
--
-- * Names are the p.114 list's, without its parentheses. The fuller heading
--   each entry carries is in its description. The list's "Neutral Atemi" is
--   stored as Neural Atemi, the heading's spelling (p.116).
-- * No page states a Chi polarity for these three categories: polarity is NULL.
-- * Only two cost Chi: Mystic Invisibility and Chi Gung.
-- * Atemi works only with the form that taught it (p.116). `form` names ONE
--   form that owns a power, so it stays NULL and each description says it.
-- * Dim Mak is given to Tien-Hsueh and may be picked only by Chi Hsuan Men
--   (7), Jujutsu (11) and Ch'in-Na (12). min_level is 7, the earliest level any
--   form may PICK it. The other two levels and the list of forms are in the
--   description, since one row holds one form and one level.
-- * Dim Mak's alignment is the page's: it bars good alignments (Principled and
--   Scrupulous, p.18) and does not name the selfish ones.
-- * Body Hardening bonuses are in the descriptions: the table has no bonus
--   column.
--
-- Guarded: INSERT OR IGNORE on the UNIQUE name. A re-run is a no-op.

INSERT OR IGNORE INTO martial_art_powers (name, category, polarity, chi_cost, chi_note, form, alignment, min_level, source, source_book, system, range, duration, damage, saving_throw, description, variant_note) VALUES
  ('Stealth', 'invisibility', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.114', 'ninjas-and-superspies', 'Self', NULL, NULL, NULL,
   'Art of Stealth, or Pi Mi Hsing Tung: the martial art counterpart of Prowl. Moving silently and unseen is automatic while in the dark and unsuspected. If the area is being inspected (a spotlight, for example), the chance to stay undetected is 50% +3% per level. Also teaches Jung Hua, moving silently into, out of or through water: 70% +2% per level. Deep water also requires the Swimming skill.', NULL),
  ('Hiding', 'invisibility', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.114', 'ninjas-and-superspies', 'Self', 'While motionless; hours or even days', NULL, NULL,
   'Art of Hiding, or Inpo: blending with an object or cover by staying motionless. Normally there is no chance of being detected. In a well lit area or under careful inspection the chance to stay undetected is 43% +3% per level. Needs something to hide behind or among. Moving to attack makes the character completely visible, and it cannot be started in clear view while being watched.', NULL),
  ('Evasion', 'invisibility', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.114-115', 'ninjas-and-superspies', 'Self', 'Until sighted by the opponent', NULL, NULL,
   'Art of Evasion, or Hsing Tsia: staying behind an opponent and out of his sight as he turns. Automatic against an enemy unaware of the character. If the enemy knows or suspects someone is there, the chance is 30% +3% per level. The character may keep attacking while unseen, including critical strikes and knockouts from behind. Fails if the victim has a friend to warn him or backs against a wall. Once sighted, the character cannot return to evasion without vanishing first (see Vanishing).', NULL),
  ('Vanishing', 'invisibility', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.115', 'ninjas-and-superspies', 'Self', 'One melee action (about 4 seconds)', NULL, NULL,
   'Art of Vanishing, or Sun Shih K''an Chien Chih: distracting an observer and dropping out of sight from clear view, even in combat. 70% +1% per level in full darkness with many objects to hide behind; -30% in good light and -20% on clear, flat, featureless ground, and the penalties add together. The page''s example gives a first level character 20% with both penalties, so the +1% starts at level 2. To stay unseen afterwards the character must use another art, such as Evasion or Hiding.', NULL),
  ('Disguise', 'invisibility', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.115', 'ninjas-and-superspies', 'Self', NULL, NULL, NULL,
   'Art of Disguise, or Hensho Jutsu: instantly changing posture, stance, walk and expression so as not to be recognized, or to imitate the manner of another kind of person. Automatic in a crowd of 50 or more that the character can blend into; otherwise 52% +3% per level. The Disguise skill adds +10% to avoid detection. Does not work in conspicuous clothing such as a ninja outfit, though changing it can take as little as one melee round (15 seconds).', NULL),
  ('Escape', 'invisibility', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.115', 'ninjas-and-superspies', 'Self', NULL, NULL, NULL,
   'Art of Escape, or Inton Jutsu: like Escape Artist, but the character dislocates his own bones. Escapes any handcuffs, chains, manacles, rope or plastic bonds automatically in 1D6 melee rounds, with no roll. Escapes a hold in one melee attack and a joint lock in one full melee round. Does not give the ability to pick locks or squeeze through bars.', NULL),
  ('Mystic Invisibility', 'invisibility', NULL, 1, '1 per attempt, which also uses one melee attack; then 1 per melee action or attack made while staying invisible', NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.115-116', 'ninjas-and-superspies', 'One person per melee', 'The full melee while motionless; longer by spending Chi to move', NULL, NULL,
   'Art of Mystic Invisibility, or Chi Zoshiki: clouding one opponent''s mind so that the character ceases to be visible to him, even in full view. 50% +3% per level; on a failed roll the character is not invisible. Lasts the full melee if the character stays completely motionless; running, attacking or any other action while invisible costs 1 Chi each. May be combined with the other Arts of Invisibility. Gives no other control over Chi, but automatically hides the character from a Chi Master''s Chi Awareness.', NULL),

  ('Healing', 'atemi', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.116', 'ninjas-and-superspies', 'Touch', 'Instant', NULL, NULL,
   'Healing Atemi, or Duatsu: the study of acupuncture and of reviving a character by touch. Takes one melee attack. Instantly reverses the effect of any other Atemi attack except Dim Mak, and brings a character out of knockout, stun, paralysis or any other temporary shock. Does not restore hit points, S.D.C. or Chi. Usable only with the martial art form that taught it.', NULL),
  ('Neural Atemi', 'atemi', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.116', 'ninjas-and-superspies', 'Touch', '2D6 minutes (8 to 48 melee rounds)', 'None', 'Parry or dodge only; the victim cannot roll with punch, fall or impact',
   'Neural Atemi, or Kyosho: a paralyzing touch. The character names the body part, then must strike without being parried or dodged; that hand, arm or leg is paralyzed automatically. After two successful paralyzing touches on the same opponent, a third immobilizes the whole body for 2D6 minutes. Usable only with the martial art form that taught it.', 'The list on p.114 prints "Neutral Atemi"; the heading on p.116 prints "Neural Atemi", which is used here.'),
  ('Blood Flow', 'atemi', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.116', 'ninjas-and-superspies', 'Touch', 'Instant', '1D8 direct to hit points, no damage bonus', 'Parry or dodge',
   'Blood Flow Atemi, or Chirigi: damage goes straight to hit points, past the victim''s S.D.C. The strike must be 9 or higher and not be parried or dodged; normal strike bonuses apply. Delivered only as a fingertip or fore-knuckle strike, and a form without either cannot take this power. Usable only with the martial art form that taught it.', NULL),
  ('Grasping Hand', 'atemi', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.116', 'ninjas-and-superspies', 'Touch', 'While the hold is kept', '2D6 per melee round, +1 at levels 2, 4, 6, 8, 10, 12 and 14', NULL,
   'Grasping Hand Atemi, or Kansetsu Waza: bone-locking that dislocates an opponent''s joints. The character must first succeed with a hold or joint lock. The first attack of the hold does no damage; the rest of that melee and each later one does 2D6 per melee round. Usable only with the martial art form that taught it.', NULL),
  ('Open Hand', 'atemi', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.116', 'ninjas-and-superspies', '2 ft (0.6 m) from the victim', '2D6 melee rounds (deafen, stun)', 'Sonic wave: 1D6 direct to hit points, no damage bonus; the others none', 'The victim cannot roll with punch, fall or impact',
   'Open Hand Atemi: an attack by the sound of a single hand clap, one of four kinds each time. Deafen: no hearing for 2D6 melees. Stun: for 2D6 melee rounds the victim can only defend himself, at -3 to dodge, parry and roll. Knock down: no damage, but the victim loses one melee attack and initiative. Sonic wave: 1D6 to hit points, and deafens for 2D6 melees. The first Open Hand attack is +4 to strike. Each use takes one melee attack. The deafened are -1 to parry and dodge and cannot defend against sneak attacks or hear warnings. Usable only with the martial art form that taught it.', NULL),
  ('Withering Flesh', 'atemi', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.116', 'ninjas-and-superspies', 'Touch', NULL, 'First punch halves S.D.C.; second reduces it to 1. Never hit points', 'Roll with punch, fall or impact: only 1D6 S.D.C.',
   'Withering Flesh Atemi, or Iken Hisatsu: strips away a victim''s natural S.D.C. and leaves him open to attacks on hit points. The first successful punch leaves half his S.D.C., the second leaves one point. A successful roll with punch, fall or impact cuts the damage to 1D6 S.D.C. Usable only with the martial art form that taught it.', NULL),
  ('Dim Mak', 'atemi', NULL, NULL, NULL, NULL, 'Never used by good alignments', 7, 'seed', 'Ninjas & Superspies p.116-117, 162', 'ninjas-and-superspies', 'Touch', 'Until cured', 'On a successful roll: 1 point plus damage bonus, direct to hit points, instead of the affliction', 'Parry or dodge avoids it; roll with punch, fall or impact escapes the affliction',
   'Automatic for Tien-Hsueh. The only other forms that may take it are Chi Hsuan Men (from level 7), Jujutsu (from level 11) and Ch''in-Na (from level 12). Delivered as a one finger attack. The victim loses the natural ability to regenerate Chi, so Chi wears away to zero; at zero he cannot recover S.D.C. or hit points and grows ever more open to injury, disease and death. Healing Atemi does not reverse it. No cure is known to the players: finding one is a quest whose answer the G.M. chooses (p.162). Usable only with the martial art form that taught it.', NULL),

  ('Stone Ox', 'body_hardening', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'Permanent', NULL, NULL,
   'Training to take punishment: waterfalls, blows from fellow students and wood chopping. Bonuses: +2 to P.E. and +25 to S.D.C. Works with any martial art form.', NULL),
  ('Winter Training', 'body_hardening', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'Permanent', NULL, NULL,
   'Headed Combination of Kangeiko and Shochu Geiko on p.117: winter training under freezing water and summer training under a tropical sun. The character can stand severe heat or cold unprotected for a full 24 hours without ill effect. Bonuses: +2D6 to S.D.C., +1D6 to hit points and +1 to P.E. Works with any martial art form.', NULL),
  ('Iron Hand', 'body_hardening', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'Permanent', '+2 on all hand strikes', NULL,
   'Iron Hand, or Kanshu: hands toughened until striking hard objects does not hurt them. Bonuses: +1 to P.S., +2 to damage on all hand strikes whatever the form, and +5 to S.D.C. Combined with Tamashiwara (see Martial Art Techniques), the character can break things with hand strikes and take no damage even on a failed roll. Works with any martial art form.', NULL),
  ('Chi Gung', 'body_hardening', NULL, 2, '2 per melee round of use, started before initiative is determined', NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'One melee round per 2 Chi', NULL, NULL,
   'Toughens the skin against blades and arrows. While in use the character has a natural A.R. of 13, +1 at levels 3, 6, 9, 12 and 15. Must be started before the melee round begins. Also allows feats such as resisting blades and sword points and walking on hot coals or broken glass unharmed. Works against fire and flame throwers, but not against energy blasts, psionics, magic, bullets, explosives or most modern weapons. Bonus: +10 to S.D.C., once. Works with any martial art form.', NULL),
  ('Dam Sum Sing', 'body_hardening', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'Permanent', NULL, NULL,
   'Strength and endurance training in which partners trade full power strikes and blocks. Bonuses: +1 to P.S., +1 to P.E. and +10 to S.D.C. Works with any martial art form.', NULL),
  ('Wrist Hardening', 'body_hardening', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'Permanent', NULL, NULL,
   'Exercises that build up the wrists. +5% to escape from arm holds, and wrist joint locks can be escaped without harm. Bonuses: +1 to P.S. and +4 to S.D.C. Works with any martial art form.', NULL),
  ('Kick Practice', 'body_hardening', NULL, NULL, NULL, NULL, NULL, NULL, 'seed', 'Ninjas & Superspies p.117', 'ninjas-and-superspies', 'Self', 'Permanent', '+1 on all kick attacks', NULL,
   'Kick Practice, or Chagi: repeated kicks at every height. The character can do the splits, kick straight up over his head, and jump, kick something directly overhead and land standing. Bonuses: +2 to strike and +1 to damage on all kick attacks, and +1D6 to Spd. Works with any martial art form.', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 21 powers are in, 7 to a category' AS assertion,
  sum(category = 'invisibility') * 100 + sum(category = 'atemi') * 10 + sum(category = 'body_hardening') AS got, 777 AS want
  FROM martial_art_powers WHERE system = 'ninjas-and-superspies' AND source_book LIKE 'Ninjas & Superspies p.%'
   AND name IN ('Stealth', 'Hiding', 'Evasion', 'Vanishing', 'Disguise', 'Escape', 'Mystic Invisibility',
     'Healing', 'Neural Atemi', 'Blood Flow', 'Grasping Hand', 'Open Hand', 'Withering Flesh', 'Dim Mak',
     'Stone Ox', 'Winter Training', 'Iron Hand', 'Chi Gung', 'Dam Sum Sing', 'Wrist Hardening', 'Kick Practice');
SELECT 'Mystic Invisibility costs 1 Chi and Chi Gung 2, each with its note' AS assertion,
  sum(CASE name WHEN 'Mystic Invisibility' THEN 10 * chi_cost ELSE chi_cost END) AS got, 12 AS want
  FROM martial_art_powers WHERE name IN ('Mystic Invisibility', 'Chi Gung') AND chi_note IS NOT NULL;
SELECT 'Dim Mak opens at level 7 and carries its alignment bar' AS assertion, min_level AS got, 7 AS want
  FROM martial_art_powers WHERE name = 'Dim Mak' AND alignment IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~813-ninjas-and-superspies-powers-a.sql');
