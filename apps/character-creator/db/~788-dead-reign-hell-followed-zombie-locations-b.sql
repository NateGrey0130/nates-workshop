-- Dead Reign Sourcebook 6: Hell Followed - S.D.C. by location for the Dead
-- Weight Zombie (p.98), Kidnapper Zombie (p.101) and Screamer Zombie (p.104),
-- 30 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the three creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~788-dead-reign-hell-followed-zombie-locations-b.sql
--
-- Every part the book prints with a figure, in printed order (ordinal), Main
-- Body included; the creature row's own sdc is the same Main Body figure. A
-- repeated part's figure is per part, as printed ("each"), and the count is in
-- its name. The note carries what the one, two and three asterisks mean in the
-- core rulebook (p.36-37). The Dead Weight Zombie prints two sets: the one
-- after the fall comes first and is what its creature row stores, and the
-- Sloucher's set it has beforehand follows, each part named "before the fall".
-- Its feet and legs print no figure after the fall, so they have no row there.
-- S.D.C. only: no part has M.D.C. Every figure was checked against a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('dead-weight-zombie', 'Hands (2)', '1D6', NULL, 'Each; a called shot (core p.36) (printed 98).', 1),
('dead-weight-zombie', 'Arms (1 or 2)', '1D8', NULL, 'Each; a called shot (core p.36) (printed 98). One arm is probably shattered. The book prints 1D8+ with no number after the plus.', 2),
('dead-weight-zombie', 'Lower Jaw', '1D6+1', NULL, 'A called shot (core p.36) (printed 98).', 3),
('dead-weight-zombie', 'Neck', '1D6+3', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 98).', 4),
('dead-weight-zombie', 'Head', '2D6+8', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 98).', 5),
('dead-weight-zombie', 'Main Body', '2D6+16', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 98). After the fall, as are the five parts above; no foot or leg still works.', 6),
('dead-weight-zombie', 'Hands (2), before the fall', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 98).', 7),
('dead-weight-zombie', 'Arms (2), before the fall', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 98).', 8),
('dead-weight-zombie', 'Feet (2), before the fall', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 98).', 9),
('dead-weight-zombie', 'Legs (2), before the fall', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 98).', 10),
('dead-weight-zombie', 'Lower Jaw, before the fall', '1D6+3', NULL, 'A called shot (core p.36) (printed 98).', 11),
('dead-weight-zombie', 'Neck, before the fall', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 98).', 12),
('dead-weight-zombie', 'Head, before the fall', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 98).', 13),
('dead-weight-zombie', 'Main Body, before the fall', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 98).', 14),
('kidnapper-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 101).', 1),
('kidnapper-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 101).', 2),
('kidnapper-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 101).', 3),
('kidnapper-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 101).', 4),
('kidnapper-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 101).', 5),
('kidnapper-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 101).', 6),
('kidnapper-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 101).', 7),
('kidnapper-zombie', 'Main Body', '4D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 101).', 8),
('screamer-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 104).', 1),
('screamer-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 104).', 2),
('screamer-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 104).', 3),
('screamer-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 104).', 4),
('screamer-zombie', 'Lower Jaw', '1D8+3', NULL, 'A called shot (core p.36) (printed 104).', 5),
('screamer-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 104).', 6),
('screamer-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 104).', 7),
('screamer-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 104).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the three zombies carry 14, 8 and 8 locations' AS assertion, count(*) AS got, 30 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('dead-weight-zombie', 'kidnapper-zombie', 'screamer-zombie');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 30 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('dead-weight-zombie', 'kidnapper-zombie', 'screamer-zombie');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 3 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('dead-weight-zombie', 'kidnapper-zombie', 'screamer-zombie');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~788-dead-reign-hell-followed-zombie-locations-b.sql');
