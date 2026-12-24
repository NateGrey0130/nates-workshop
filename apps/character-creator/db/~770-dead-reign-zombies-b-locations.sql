-- Dead Reign core rulebook - S.D.C. by location for the Thinker (p.48), Mock
-- (p.52) and Pattern Zombie (p.54), 24 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~770-dead-reign-zombies-b-locations.sql
--
-- Every part the book prints, in printed order (ordinal), Main Body included;
-- the creature row's own sdc is the same Main Body figure. A paired part's
-- figure is per limb, as printed ("each"). The note carries what the book's
-- one, two and three asterisks mean (p.36-37). S.D.C. only: no part has M.D.C.
-- The dog of p.74-75 prints no locations and has no rows here. Every figure was
-- checked against a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('thinker-zombie', 'Hands (2)', '1D6+6', NULL, 'Each; a called shot (p.36) (printed 48).', 1),
('thinker-zombie', 'Arms (2)', '1D8+8', NULL, 'Each; a called shot (p.36) (printed 48).', 2),
('thinker-zombie', 'Feet (2)', '1D6+6', NULL, 'Each; a called shot (p.36) (printed 48).', 3),
('thinker-zombie', 'Legs (2)', '2D6+10', NULL, 'Each; a called shot (p.36) (printed 48).', 4),
('thinker-zombie', 'Lower Jaw', '1D6+6', NULL, 'A called shot (p.36) (printed 48).', 5),
('thinker-zombie', 'Neck', '1D6+12', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 48).', 6),
('thinker-zombie', 'Head', '2D6+16', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 48).', 7),
('thinker-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 48).', 8),
('mock-zombie', 'Hands (2)', '1D6+6', NULL, 'Each; a called shot (p.36) (printed 52).', 1),
('mock-zombie', 'Arms (2)', '1D8+8', NULL, 'Each; a called shot (p.36) (printed 52).', 2),
('mock-zombie', 'Feet (2)', '1D6+6', NULL, 'Each; a called shot (p.36) (printed 52).', 3),
('mock-zombie', 'Legs (2)', '2D6+10', NULL, 'Each; a called shot (p.36) (printed 52).', 4),
('mock-zombie', 'Lower Jaw', '1D6+6', NULL, 'A called shot (p.36) (printed 52).', 5),
('mock-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 52).', 6),
('mock-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 52).', 7),
('mock-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 52).', 8),
('pattern-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 54).', 1),
('pattern-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (p.36) (printed 54).', 2),
('pattern-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 54).', 3),
('pattern-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (p.36) (printed 54).', 4),
('pattern-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (p.36) (printed 54).', 5),
('pattern-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 54).', 6),
('pattern-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 54).', 7),
('pattern-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 54).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the three zombies carry 8 locations each' AS assertion, count(*) AS got, 24 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('thinker-zombie', 'mock-zombie', 'pattern-zombie');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 24 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug WHERE l.creature_slug IN ('thinker-zombie', 'mock-zombie', 'pattern-zombie');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 3 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('thinker-zombie', 'mock-zombie', 'pattern-zombie') AND l.location = 'Main Body' AND l.sdc = c.sdc;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~770-dead-reign-zombies-b-locations.sql');
