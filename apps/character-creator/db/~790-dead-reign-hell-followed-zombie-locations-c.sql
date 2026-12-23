-- Dead Reign Sourcebook 6: Hell Followed - S.D.C. by location for the Seeker
-- Zombie (p.106) and Shopper Zombie (p.113), 16 creature_locations rows
-- (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the two creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~790-dead-reign-hell-followed-zombie-locations-c.sql
--
-- Every part the book prints with a figure, in printed order (ordinal), Main
-- Body included; the creature row's own sdc is the same Main Body figure. A
-- repeated part's figure is per part, as printed ("each"), and the count is in
-- its name. The note carries what the one, two and three asterisks mean in the
-- core rulebook (p.36-37). S.D.C. only: no part has M.D.C. Every figure was
-- checked against a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('seeker-zombie', 'Hands (2)', '1D6+6', NULL, 'Each; a called shot (core p.36) (printed 106).', 1),
('seeker-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 106).', 2),
('seeker-zombie', 'Feet (2)', '1D8+4', NULL, 'Each; a called shot (core p.36) (printed 106).', 3),
('seeker-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 106).', 4),
('seeker-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 106).', 5),
('seeker-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 106).', 6),
('seeker-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 106).', 7),
('seeker-zombie', 'Main Body', '4D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 106).', 8),
('shopper-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 113).', 1),
('shopper-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 113).', 2),
('shopper-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 113).', 3),
('shopper-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 113).', 4),
('shopper-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 113).', 5),
('shopper-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 113).', 6),
('shopper-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 113).', 7),
('shopper-zombie', 'Main Body', '2D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 113).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the two zombies carry 8 locations each' AS assertion, count(*) AS got, 16 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('seeker-zombie', 'shopper-zombie');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 16 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('seeker-zombie', 'shopper-zombie');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 2 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('seeker-zombie', 'shopper-zombie');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~790-dead-reign-hell-followed-zombie-locations-c.sql');
