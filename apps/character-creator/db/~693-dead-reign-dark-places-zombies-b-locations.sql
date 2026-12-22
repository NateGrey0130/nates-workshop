-- Dark Places - S.D.C. by location for the Sewer Crawler (p.24) and the
-- Impersonator Zombie (p.27), 16 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the two creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~693-dead-reign-dark-places-zombies-b-locations.sql
--
-- Every part the book prints, in printed order (ordinal), Main Body included;
-- the creature row's own sdc is the same Main Body figure. A paired part's
-- figure is per limb, as printed ("each"). The Sewer Crawler prints Feet and
-- Legs as not applicable; they are kept, S.D.C. NULL, in printed order, as the
-- Trash Crawler's are. The note carries what the book's one, two and three
-- asterisks mean (core p.36-37). S.D.C. only: no part has M.D.C.
-- The figures were read off the text layer and checked against renders of
-- cache p025 and p028 (printed 24 and 27).

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('sewer-crawler', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 24).', 1),
('sewer-crawler', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 24).', 2),
('sewer-crawler', 'Feet', NULL, NULL, 'Not applicable: it has lost its lower body or legs (printed 24).', 3),
('sewer-crawler', 'Legs', NULL, NULL, 'Not applicable: it has lost its lower body or legs (printed 24).', 4),
('sewer-crawler', 'Lower Jaw', '1D6+2', NULL, 'A called shot (core p.36) (printed 24).', 5),
('sewer-crawler', 'Neck', '1D6+8', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 24).', 6),
('sewer-crawler', 'Head', '2D6+12', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 24).', 7),
('sewer-crawler', 'Main Body', '1D6+26', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 24).', 8),
('impersonator-zombie', 'Hands (2)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 27).', 1),
('impersonator-zombie', 'Arms (2)', '1D8+8', NULL, 'Each; a called shot (core p.36) (printed 27).', 2),
('impersonator-zombie', 'Feet (2)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 27).', 3),
('impersonator-zombie', 'Legs (2)', '2D6+10', NULL, 'Each; a called shot (core p.36) (printed 27).', 4),
('impersonator-zombie', 'Lower Jaw', '1D6+6', NULL, 'A called shot (core p.36) (printed 27).', 5),
('impersonator-zombie', 'Neck', '1D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 27).', 6),
('impersonator-zombie', 'Head', '2D6+16', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 27).', 7),
('impersonator-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 27).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the two zombies carry 8 locations each' AS assertion, count(*) AS got, 16 AS want
  FROM creature_locations WHERE creature_slug IN ('sewer-crawler', 'impersonator-zombie');
SELECT 'and 14 of them print an S.D.C.' AS assertion, count(*) AS got, 14 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('sewer-crawler', 'impersonator-zombie');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 16 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug WHERE l.creature_slug IN ('sewer-crawler', 'impersonator-zombie');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 2 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('sewer-crawler', 'impersonator-zombie') AND l.location = 'Main Body' AND l.sdc = c.sdc;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~693-dead-reign-dark-places-zombies-b-locations.sql');
