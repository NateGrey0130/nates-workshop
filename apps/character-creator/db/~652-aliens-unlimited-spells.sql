-- Aliens Unlimited: the eight new spells (printed 21-22)
-- 8 spells rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~652-aliens-unlimited-spells.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- The eight new spells of Aliens Unlimited (1999, the Revised printing), printed
-- p.21-22 (cache p022-p023, page_offset 1; folio confirmed on a 110 dpi render).
-- Every name, level, P.P.E. and stat line was read off that render, and the
-- alphabetical list on p.21 agrees with each block on P.P.E. Levels come from
-- each block's heading. All are S.D.C. spells (system heroes-unlimited).
-- Diffed against production (--remote) by name, bare and prefixed, on
-- 2026-12-19 before drafting: none of the eight is held under its own name.
-- Two printed names are held by other games' spells, so these take the game
-- prefix (Nate's ruling, 2026-12-18): Heroes Unlimited: Magic Armor (Nightbane
-- RPG p.131 holds Magic Armor, level 3, 10 P.P.E.) and Heroes Unlimited: Create
-- Gravity Well (Fleets p.126 holds Space: Create Gravity Well, level 15). The
-- held rows are untouched. Breathable Air is not a retelling of Breathe Without
-- Air (Rifts Book of Magic p.96): that one removes the need to breathe for 3
-- minutes a level, this one makes the air breathable for an hour a level, so
-- same_spell_as is NULL on all eight. Resist Cold and Resist Fire and Heat are
-- general invocations; the catalog held only tradition rows (Air:, Fire:,
-- Water:) of the first and a different Resist Fire. tradition is NULL, as on the
-- Revised core's spells. Energy Fist's Rifts figures (3D6 M.D., 20 P.P.E., 7th
-- level) are kept in its description. Cold Wall's 90 feet (29 m) is as printed.

INSERT OR IGNORE INTO spells (name, level, ppe, ppe_note, variant_note, source, source_book, system, range, duration, damage, saving_throw, area_of_effect, casting_time, description, same_spell_as, tradition, ppe_permanent) VALUES
  ('Breathable Air', 3, 5, NULL, NULL, 'import', 'Aliens Unlimited p.21', 'heroes-unlimited', 'Self or others by touch', 'One hour per level of experience', NULL, 'None', NULL, NULL, 'Does not stop normal breathing; instead it makes the surrounding air or water breathable for the recipient, so an alien from a toxic or underwater world can breathe an atmosphere harmful to it, and a human can survive underwater or in a toxic atmosphere. It also works on air suddenly fouled by toxins or gases.', NULL, NULL, NULL),
  ('Cold Wall', 3, 15, NULL, NULL, 'import', 'Aliens Unlimited p.21', 'heroes-unlimited', '90 feet (29 m)', '10 melees per level', '4D6 per five feet (1.5 m) of depth passed through; 1D4x10 to aliens from thermal worlds', 'None', 'A stationary wall 10 feet high, 15 feet long and 5 feet deep (3.0 x 4.5 x 1.5 m) per level of the caster', NULL, 'Creates a stationary wall of deadly cold. Anyone touching or moving through it takes damage for each five feet of its depth, and objects inside the area start to freeze.', NULL, NULL, NULL),
  ('Heroes Unlimited: Create Gravity Well', 7, 45, NULL, NULL, 'import', 'Aliens Unlimited p.21-22', 'heroes-unlimited', 'Half a mile (0.8 km) per level of experience', 'One melee per level of the caster, or until used', NULL, 'None', NULL, NULL, 'Space-travel magic: creates a temporary artificial gravity well for point-to-point travel, opens an existing well, or activates a gateway structure. A natural well or gateway works normally; a magic-made well passes only a ship of up to 50 tons (45 metric tons) per level of the caster. The chance of emerging at the intended well is the same as the Teleport spell''s chance of success (table on Heroes Unlimited p.339). Named with the game prefix because Fleets of the Three Galaxies holds Space: Create Gravity Well, a different spell.', NULL, NULL, NULL),
  ('Energy Fist', 6, 15, NULL, NULL, 'import', 'Aliens Unlimited p.22', 'heroes-unlimited', 'Self', '4 melees (one minute) per level of experience', '3D6 per punch', 'Dodge or parry with weapon', NULL, NULL, 'Sheathes one hand of the caster in a glowing energy field; a second casting is needed for each further hand. Punches inflict 3D6, and the hand can grab or parry energy weapons, burning objects, live cables, magic flaming swords and energy blasts without harm (-4 to parry energy blasts). Anyone parrying or holding the fist bare-handed takes 1D6 even on a successful parry. Counts as a magic weapon for what it can damage. Only the sheathed hand is protected. The book gives a Rifts version: 3D6 M.D., 20 P.P.E., a 7th level spell.', NULL, NULL, NULL),
  ('Ice Blast', 5, 10, NULL, NULL, 'import', 'Aliens Unlimited p.22', 'heroes-unlimited', '90 feet (27 m)', 'Instant', '1D6 per level of the caster; double against aliens from thermal worlds', 'Dodge', 'A cone from the caster out to 90 feet (27 m), 5 feet (1.5 m) wide where it strikes', NULL, 'A cone of intense cold. A victim who knows it is coming can dodge it on a roll of 18 or higher, as against a fireball.', NULL, NULL, NULL),
  ('Heroes Unlimited: Magic Armor', 1, 5, NULL, NULL, 'import', 'Aliens Unlimited p.22', 'heroes-unlimited', 'Self', '5 melees per level of the caster', NULL, 'None', NULL, NULL, 'A cheaper, weaker form of Armor of Ithan: magical armor of A.R. 13 and 110 S.D.C. Named with the game prefix because the Nightbane RPG holds Magic Armor, a different spell.', NULL, NULL, NULL),
  ('Resist Cold', 3, 3, NULL, NULL, 'import', 'Aliens Unlimited p.22', 'heroes-unlimited', 'Self or others by touch', '10 melees per level', NULL, 'None', NULL, NULL, 'Protects against cold, so an alien from a thermal world can go without an environmental suit below its tolerance; cold and cold-based magic do half damage.', NULL, NULL, NULL),
  ('Resist Fire and Heat', 3, 3, NULL, NULL, 'import', 'Aliens Unlimited p.22', 'heroes-unlimited', 'Self or others by touch', '20 melees per level', NULL, 'None', NULL, NULL, 'Resist Fire extended to heat, so an alien from a frozen world can go without an environmental suit above its tolerance; fire does half damage.', NULL, NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 8 spells rows are in' AS assertion, count(*) AS got, 8 AS want
  FROM spells WHERE name IN ('Breathable Air', 'Cold Wall', 'Heroes Unlimited: Create Gravity Well', 'Energy Fist', 'Ice Blast', 'Heroes Unlimited: Magic Armor', 'Resist Cold', 'Resist Fire and Heat') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~652-aliens-unlimited-spells.sql');
