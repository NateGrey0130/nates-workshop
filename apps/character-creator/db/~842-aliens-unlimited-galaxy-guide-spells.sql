-- Aliens Unlimited Galaxy Guide: the eight new spells (printed 209, 224)
-- 8 spells rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~842-aliens-unlimited-galaxy-guide-spells.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- The eight new spells of the Aliens Unlimited Galaxy Guide (2001), printed p.209
-- and p.224 (cache p210 and p225, page_offset 1; both folios confirmed on 170 dpi
-- renders). Every name, level, P.P.E. and stat line was read off those renders.
-- All are system heroes-unlimited.
-- Diffed against production (--remote) by name on 2026-12-24 before drafting: none
-- of the eight is held. The diff's one match, Metamorphosis: Energy to Condition:
-- Energy (Palladium Fantasy p.128-129), is a false alias. No printed name is held
-- by another game's spell, so none takes the Heroes Unlimited: prefix. The nearest
-- held rows are separate spells at other levels and costs (Space: Gravity Field,
-- level 11, 180 P.P.E.; Space: Radiation Shielding, level 3, 6 P.P.E.; Space:
-- Impervious to Vacuum, level 4, 10 P.P.E.), so same_spell_as is NULL. tradition
-- is NULL, as on the Aliens Unlimited spells.
-- Sticky Feet is complete: the survey took printed 224 to end mid-entry, but the
-- render shows its last sentence finished above an illustration that closes the
-- page, so the row carries no cut-off note.
-- Area Gravity Field's Range line prints a 30 foot radius and its text a 30 foot
-- diameter; both are kept. Energy Disruption on p.209 is a usage note for a spell
-- held already, not a new spell. Lightning Rider (p.210) is a power, not a spell;
-- only its hacking bonuses are used, by Metamorphosis: Energy.

INSERT OR IGNORE INTO spells (name, level, ppe, ppe_note, variant_note, source, source_book, system, range, duration, damage, saving_throw, area_of_effect, casting_time, description, same_spell_as, tradition, ppe_permanent) VALUES
  ('Machine Empathy', 5, 15, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.209', 'heroes-unlimited', '25 feet (7.6 m) +5 feet (1.5 m) per level', '10 minutes +1 minute per level', NULL, 'None; only works on computers and intelligent machines', NULL, NULL, 'Links the recipient to a nearby electronic machine so the two can communicate. A machine that is not self-aware but handles many tasks, such as a computer, is worked by touch or an input device, programs and software included, far faster than normal. Self-aware computers and artificial intelligences can be talked to but not ordered or controlled. The recipient gains only about 30% working knowledge of the machine, against 88% for the psionic power Telemechanics. Hacking bonuses: +2 attacks/actions per melee round, +2 to strike, +2 to parry and dodge, automatic parry, and +10% to computer skills against passive security.', NULL, NULL, NULL),
  ('Metamorphosis: Energy', 11, 125, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.209', 'heroes-unlimited', '50 feet (15.3 m)', '30 minutes +2 minutes per level; another 125 P.P.E. extends it for a further full period', NULL, 'None; only works on willing participants', NULL, 'Ritual only', 'Ritual only. Turns the subject into energy and moves him at once into a computer, which must be nearby. He can then travel the phone lines and cables of any computer network, as a Lightning Rider does, but has none of the Lightning Rider''s offensive powers. He must stay inside a computer or other data transfer device until the duration ends; leaving sooner ends the spell immediately. Hacking bonuses are those of the Lightning Rider (p.210): +2 attacks/actions per melee round, +2 on initiative, +3 to strike and parry, +4 to dodge, automatic parry, and +15% to computer skills against passive security.', NULL, NULL, NULL),
  ('Area Gravity Field', 7, 25, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.224', 'heroes-unlimited', 'The caster and a 30 foot (9 m) radius around him', '2 minutes per level of the caster', NULL, 'None', '30 foot (9 m) radius by the Range line; the text says 30 feet (9 m) in diameter', NULL, 'Creates Earth-equivalent gravity in an area around the caster, for everyone inside it. The area stays where it was cast and does not follow the caster; those inside move about normally, and anyone who leaves is subject to whatever gravity exists outside. It can give a small spacecraft limited gravity or hold a group inside a ruptured hull. The book disagrees with itself on the size: a 30 foot radius in the Range line, a 30 foot diameter in the text.', NULL, NULL, NULL),
  ('Atmosphere Bubble', 7, 20, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.224', 'heroes-unlimited', 'Self or target up to 60 feet (18.3 m) away', '3 minutes per level', NULL, 'Standard; a willing subject can choose to fail', 'A bubble 6 feet (1.8 m) in diameter', NULL, 'Surrounds the caster or another individual with a bubble of atmosphere, which up to five characters can share. It can have any composition the caster knows: assume the air of his native world and at least six other common atmospheres. When he touches the recipient he can create the right mix for that being without knowing it. Used offensively, it can suffocate a being that cannot breathe the chosen atmosphere; the victim saves against magic, and a successful save negates the spell and the bubble vanishes.', NULL, NULL, NULL),
  ('Personal Gravity Field', 3, 6, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.224', 'heroes-unlimited', 'Self', 'One minute per level of experience', NULL, 'None', NULL, NULL, 'Gives the caster the normal gravity of his home world, on a planet or a spaceship. It also anchors him to the outside of a spaceship or object, where he can fight without zero gravity penalties while grounded. If he jumps off the hull he is adrift and weightless, and suffers the zero gravity penalties.', NULL, NULL, NULL),
  ('Protection from Radiation', 3, 5, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.224', 'heroes-unlimited', 'Self or others by touch', '5 minutes per level of the caster', NULL, 'None, unless the recipient does not want the protection', NULL, NULL, 'Protects the recipient completely from harmful radiation. One casting can cover two people if the caster touches both at the same time.', NULL, NULL, NULL),
  ('Protection from Space', 9, 40, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.224', 'heroes-unlimited', 'Self, another by touch, or a target up to 100 feet (30.5 m) away', '5 minutes per level of the caster', NULL, 'None; cannot be used offensively on an unwilling victim', NULL, NULL, 'The recipient can breathe without air and is impervious to the hazards of space, such as cold and radiation, with no spacesuit. It gives no special combat or movement powers and does not make him a Space Native.', NULL, NULL, NULL),
  ('Sticky Feet', 2, 4, NULL, NULL, 'import', 'Aliens Unlimited Galaxy Guide p.224', 'heroes-unlimited', '20 feet (6.1 m) +10 feet (3 m) per level of experience', '3 minutes per level of experience', NULL, 'None; anyone entering the area is affected', NULL, NULL, 'Lays a long, sticky carpet, a weaker relative of Carpet of Adhesion that slows instead of trapping: speed is reduced by 25%. Characters and vehicles with Supernatural P.S. or a speed above 100 mph (160 km) are not affected. On the outside of a spacecraft it lets workers walk the hull without a tether and anchors people and objects in space. Under gravity it cannot hold more than 40 pounds (18 kg) to the side of a building.', NULL, NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 8 spells rows are in' AS assertion, count(*) AS got, 8 AS want
  FROM spells WHERE name IN ('Machine Empathy', 'Metamorphosis: Energy', 'Area Gravity Field', 'Atmosphere Bubble', 'Personal Gravity Field', 'Protection from Radiation', 'Protection from Space', 'Sticky Feet') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~842-aliens-unlimited-galaxy-guide-spells.sql');
