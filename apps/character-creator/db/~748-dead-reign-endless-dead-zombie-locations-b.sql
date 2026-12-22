-- Dead Reign Sourcebook 3: Endless Dead - S.D.C. by location for its last four new zombies
-- (creature_locations, migration 095). Sorts after ~747-dead-reign-endless-dead-zombies-b.sql,
-- which writes the creatures these rows belong to; creatures.sdc there is the Main Body figure.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~748-dead-reign-endless-dead-zombie-locations-b.sql
--
-- Hand-written: scripts/bestiary-sql.mjs does not write creature_locations. Figures as printed: Silent
-- Sloucher 13, Spare-Parts Thinker 15, Twin Speedster Zombie 16-17, Walking Grave 19 (cache p014, p016,
-- p017-p018, p020; page_offset 1), each read on a page render. A location printed with a count is one row
-- whose S.D.C. is for each; the Walking Grave's counts are dice. The book marks each location with one,
-- two or three asterisks, keyed in the core Dead Reign RPG (printed 36-37): limb, neck/head and main
-- body; each note says which rule applies, as in ~698-. The second twin's Main Body is a row of its own.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('silent-sloucher', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 13).', 1),
('silent-sloucher', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 13).', 2),
('silent-sloucher', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 13).', 3),
('silent-sloucher', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 13).', 4),
('silent-sloucher', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 13).', 5),
('silent-sloucher', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 13).', 6),
('silent-sloucher', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 13).', 7),
('silent-sloucher', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 13).', 8),
('spare-parts-thinker', 'Hands (2-4)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 15). +2D4x10 if replaced with metal pieces.', 1),
('spare-parts-thinker', 'Arms (2-4)', '1D8+8', NULL, 'Each; a called shot (core p.36) (printed 15). +2D4x10 if replaced with metal pieces.', 2),
('spare-parts-thinker', 'Feet (2-4)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 15).', 3),
('spare-parts-thinker', 'Legs (2-4)', '2D6+10', NULL, 'Each; a called shot (core p.36) (printed 15).', 4),
('spare-parts-thinker', 'Lower Jaw', '1D6+6', NULL, 'A called shot (core p.36) (printed 15).', 5),
('spare-parts-thinker', 'Neck', '1D6+12', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 15).', 6),
('spare-parts-thinker', 'Head', '2D6+16', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 15). 1D4x10+30 when it wears a helmet.', 7),
('spare-parts-thinker', 'Main Body', '6D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 15). Patches of armor included.', 8),
('twin-speedster-zombie', 'Hands (2-4)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 16).', 1),
('twin-speedster-zombie', 'Arms (2-4)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 16).', 2),
('twin-speedster-zombie', 'Feet (3-4)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 16).', 3),
('twin-speedster-zombie', 'Legs (3-4)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 16).', 4),
('twin-speedster-zombie', 'Lower Jaw (1-2)', '1D6+3', NULL, 'Each; a called shot (core p.36) (printed 16).', 5),
('twin-speedster-zombie', 'Neck (2)', '1D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 16).', 6),
('twin-speedster-zombie', 'Head (2)', '2D6+14', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 16).', 7),
('twin-speedster-zombie', 'Main Body', '4D6+20', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 17). One twin''s.', 8),
('twin-speedster-zombie', 'Other Twin Main Body', '4D6+20', NULL, 'The second twin''s Main Body, added to the pair''s; less than a whole zombie''s (printed 17).', 9),
('walking-grave', 'Hands (2D6x10)', '1D6+1', NULL, 'Each; a called shot (core p.36) (printed 19).', 1),
('walking-grave', 'Arms (1D6x10)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 19). The Centipede form has 1D4x10% more (printed 18).', 2),
('walking-grave', 'Feet (4D6)', '1D6', NULL, 'Each; a called shot (core p.36) (printed 19).', 3),
('walking-grave', 'Pillar Legs & Feet (1D4+2)', '1D6x10+20', NULL, 'Each, massive; a called shot (core p.36) (printed 19).', 4),
('walking-grave', 'Other Legs (2D4)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 19).', 5),
('walking-grave', 'Necks (4D6)', '1D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 19).', 6),
('walking-grave', 'Heads (1D4x10)', '2D6+14', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 19).', 7),
('walking-grave', 'Faces (5D6)', '2D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 19).', 8),
('walking-grave', 'Biting & Moaning Mouths (4D6)', '1D6+3', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 19).', 9),
('walking-grave', 'Main Body', '2D6x100+266', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 19). Double this and every figure above for a truly massive one.', 10);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the four zombies carry 35 locations' AS assertion, count(*) AS got, 35 AS want
  FROM creature_locations WHERE creature_slug IN ('silent-sloucher', 'spare-parts-thinker', 'twin-speedster-zombie', 'walking-grave');
SELECT 'each Main Body equals its creature''s sdc' AS assertion, count(*) AS got, 4 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
  WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('silent-sloucher', 'spare-parts-thinker', 'twin-speedster-zombie', 'walking-grave');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~748-dead-reign-endless-dead-zombie-locations-b.sql');
