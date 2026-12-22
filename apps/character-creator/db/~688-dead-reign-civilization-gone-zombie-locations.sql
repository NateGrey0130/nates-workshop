-- Dead Reign Sourcebook 1: Civilization Gone - S.D.C. by location for its three new zombies
-- (creature_locations, migration 095). Sorts after ~687-dead-reign-civilization-gone-zombies.sql,
-- which writes the creatures these rows belong to; creatures.sdc there is the Main Body figure.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~688-dead-reign-civilization-gone-zombie-locations.sql
--
-- Hand-written: scripts/bestiary-sql.mjs does not write creature_locations. Figures as printed: Juggernaut 39,
-- Trash Crawler 41, Pretty Zombie 43 (cache p040, p042, p044; page_offset 1). A two-of location is one row
-- whose S.D.C. is for each. The book marks each location with one, two or three asterisks, keyed in the core
-- Dead Reign RPG (printed 36-37): limb, neck/head and main body; each note says which rule applies.
-- The Trash Crawler prints Feet and Legs as not applicable; they are kept, S.D.C. NULL, in printed order.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('juggernaut-zombie', 'Hands (2)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 39).', 1),
('juggernaut-zombie', 'Arms (2)', '2D6+8', NULL, 'Each; a called shot (core p.36) (printed 39).', 2),
('juggernaut-zombie', 'Feet (2)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 39).', 3),
('juggernaut-zombie', 'Legs (2)', '2D6+12', NULL, 'Each; a called shot (core p.36) (printed 39).', 4),
('juggernaut-zombie', 'Lower Jaw', '1D6+5', NULL, 'A called shot (core p.36) (printed 39).', 5),
('juggernaut-zombie', 'Neck', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 39).', 6),
('juggernaut-zombie', 'Head', '2D6+20', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 39).', 7),
('juggernaut-zombie', 'Main Body', '4D6+42', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 39).', 8),
('trash-crawler', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 41).', 1),
('trash-crawler', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 41).', 2),
('trash-crawler', 'Feet', NULL, NULL, 'Not applicable: it has no legs (printed 41).', 3),
('trash-crawler', 'Legs', NULL, NULL, 'Not applicable: it has no legs (printed 41).', 4),
('trash-crawler', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 41).', 5),
('trash-crawler', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 41).', 6),
('trash-crawler', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 41).', 7),
('trash-crawler', 'Main Body', '1D6+25', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 41).', 8),
('pretty-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 43).', 1),
('pretty-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 43).', 2),
('pretty-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 43).', 3),
('pretty-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 43).', 4),
('pretty-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 43).', 5),
('pretty-zombie', 'Neck', '2D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 43).', 6),
('pretty-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 43).', 7),
('pretty-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 43).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the three zombies carry 24 locations' AS assertion, count(*) AS got, 24 AS want
  FROM creature_locations WHERE creature_slug IN ('juggernaut-zombie', 'trash-crawler', 'pretty-zombie');
SELECT 'and 22 of them print an S.D.C.' AS assertion, count(*) AS got, 22 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('juggernaut-zombie', 'trash-crawler', 'pretty-zombie');
SELECT 'each Main Body equals its creature''s sdc' AS assertion, count(*) AS got, 3 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
  WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('juggernaut-zombie', 'trash-crawler', 'pretty-zombie');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~688-dead-reign-civilization-gone-zombie-locations.sql');
