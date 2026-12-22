-- Dark Places - S.D.C. by location for the Bug Boy (p.18) and Worm Meat (p.22)
-- zombies, 16 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the two creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~690-dead-reign-dark-places-zombies-a-locations.sql
--
-- Every part the book prints, in printed order (ordinal), Main Body included;
-- the creature row's own sdc is the same Main Body figure. A paired part's
-- figure is per limb, as printed ("each"). The note carries what the book's
-- one, two and three asterisks mean (core p.36-37). S.D.C. only: no part has M.D.C.
-- The figures were read off the text layer and checked against renders of
-- cache p019 and p023 (printed 18 and 22).

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('bug-boy', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 18).', 1),
('bug-boy', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 18).', 2),
('bug-boy', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 18).', 3),
('bug-boy', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 18).', 4),
('bug-boy', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 18).', 5),
('bug-boy', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 18).', 6),
('bug-boy', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 18).', 7),
('bug-boy', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 18).', 8),
('worm-meat', 'Hands (2)', '1D6+5', NULL, 'Each; a called shot (core p.36) (printed 22).', 1),
('worm-meat', 'Arms (2)', '1D8+7', NULL, 'Each; a called shot (core p.36) (printed 22).', 2),
('worm-meat', 'Feet (2)', '1D6+5', NULL, 'Each; a called shot (core p.36) (printed 22).', 3),
('worm-meat', 'Legs (2)', '2D6+7', NULL, 'Each; a called shot (core p.36) (printed 22).', 4),
('worm-meat', 'Lower Jaw', '1D6+4', NULL, 'A called shot (core p.36) (printed 22).', 5),
('worm-meat', 'Neck', '1D6+11', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 22).', 6),
('worm-meat', 'Head', '2D6+16', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 22).', 7),
('worm-meat', 'Main Body', '3D6+32', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 22).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the two zombies carry 8 locations each' AS assertion, count(*) AS got, 16 AS want
  FROM creature_locations WHERE creature_slug IN ('bug-boy', 'worm-meat');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 16 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug WHERE l.creature_slug IN ('bug-boy', 'worm-meat');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 2 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('bug-boy', 'worm-meat') AND l.location = 'Main Body' AND l.sdc = c.sdc;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~690-dead-reign-dark-places-zombies-a-locations.sql');
