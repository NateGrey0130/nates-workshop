-- Dead Reign Sourcebook 3: Endless Dead - S.D.C. by location for its first four new zombies
-- (creature_locations, migration 095). Sorts after ~697-dead-reign-endless-dead-zombies-a.sql,
-- which writes the creatures these rows belong to; creatures.sdc there is the Main Body figure.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~698-dead-reign-endless-dead-zombie-locations-a.sql
--
-- Hand-written: scripts/bestiary-sql.mjs does not write creature_locations. Figures as printed: Fast-Slow
-- Zombie 7, Fused Zombie 9, Multi-Zombie 10, Parasite Juggernaut 11 (cache p008, p010, p011, p012;
-- page_offset 1). A location printed with a count is one row whose S.D.C. is for each. The book marks
-- each location with one, two or three asterisks, keyed in the core Dead Reign RPG (printed 36-37):
-- limb, neck/head and main body; each note says which rule applies. The extra Main Body of the other
-- zombies in an amalgamation, and the Parasite Juggernaut's four-asterisk parasite head and body, are
-- rows of their own, after the host's Main Body.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('fast-slow-zombie', 'Hands (3-4)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 7).', 1),
('fast-slow-zombie', 'Arms (3-4)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 7).', 2),
('fast-slow-zombie', 'Feet (3-4)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 7).', 3),
('fast-slow-zombie', 'Legs (3-4)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 7).', 4),
('fast-slow-zombie', 'Lower Jaw (2)', '1D6+3', NULL, 'Each; a called shot (core p.36) (printed 7).', 5),
('fast-slow-zombie', 'Neck (2)', '1D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 7).', 6),
('fast-slow-zombie', 'Head (2)', '2D6+14', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 7).', 7),
('fast-slow-zombie', 'Main Body', '3D6+26', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 7). The Fast Attack Zombie''s; the figures above are its too.', 8),
('fast-slow-zombie', 'Slow Zombie Main Body', '2D6+30', NULL, 'The other half''s Main Body, added to the pair''s; less than a whole zombie''s (printed 7).', 9),
('fused-zombie', 'Hands (3-6)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 9).', 1),
('fused-zombie', 'Arms (3-6)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 9).', 2),
('fused-zombie', 'Feet (2-6)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 9).', 3),
('fused-zombie', 'Legs (2-6)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 9).', 4),
('fused-zombie', 'Lower Jaw (1-3)', '1D6+3', NULL, 'Each; a called shot (core p.36) (printed 9).', 5),
('fused-zombie', 'Neck (1-3)', '1D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 9).', 6),
('fused-zombie', 'Head (1-3)', '2D6+14', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 9).', 7),
('fused-zombie', 'Main Body', '4D6+20', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 9).', 8),
('fused-zombie', 'Other Zombie Main Body', '3D6+20', NULL, 'Each further zombie in it adds this to the Main Body; less than a whole zombie''s (printed 9).', 9),
('multi-zombie', 'Hands (2-6)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 10).', 1),
('multi-zombie', 'Arms (2-6)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 10).', 2),
('multi-zombie', 'Feet (2-4)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 10).', 3),
('multi-zombie', 'Legs (2-4)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 10).', 4),
('multi-zombie', 'Lower Jaw (1-3)', '1D6+3', NULL, 'Each; a called shot (core p.36) (printed 10).', 5),
('multi-zombie', 'Neck (1-3)', '1D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 10).', 6),
('multi-zombie', 'Head (1-3)', '2D6+14', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 10).', 7),
('multi-zombie', 'Main Body', '2D6+22', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 10). The other zombies in it add their S.D.C., or the type''s bonus.', 8),
('parasite-juggernaut', 'Juggernaut Hands', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 11).', 1),
('parasite-juggernaut', 'Parasite Zombie Hands', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 11).', 2),
('parasite-juggernaut', 'Juggernaut Arms', '2D6+8', NULL, 'Each; a called shot (core p.36) (printed 11).', 3),
('parasite-juggernaut', 'Parasite Zombie Arms', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 11).', 4),
('parasite-juggernaut', 'Feet (2)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 11).', 5),
('parasite-juggernaut', 'Legs (2)', '2D6+12', NULL, 'Each; a called shot (core p.36) (printed 11).', 6),
('parasite-juggernaut', 'Lower Jaw', '1D6+5', NULL, 'A called shot (core p.36) (printed 11).', 7),
('parasite-juggernaut', 'Neck', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 11).', 8),
('parasite-juggernaut', 'Head', '2D6+20', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 11).', 9),
('parasite-juggernaut', 'Main Body', '6D6+46', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 11). The Juggernaut host''s.', 10),
('parasite-juggernaut', 'Parasite Zombie Head', '2D6+14', NULL, 'Each parasite''s; destroying it leaves that parasite unable to act (printed 11-12).', 11),
('parasite-juggernaut', 'Parasite Zombie Main Body', '1D6+24', NULL, 'Each parasite''s half body, less than a whole Crawler''s; emptying it leaves that parasite unable to act (printed 11-12).', 12);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the four zombies carry 38 locations' AS assertion, count(*) AS got, 38 AS want
  FROM creature_locations WHERE creature_slug IN ('fast-slow-zombie', 'fused-zombie', 'multi-zombie', 'parasite-juggernaut');
SELECT 'each Main Body equals its creature''s sdc' AS assertion, count(*) AS got, 4 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
  WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('fast-slow-zombie', 'fused-zombie', 'multi-zombie', 'parasite-juggernaut');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~698-dead-reign-endless-dead-zombie-locations-a.sql');
