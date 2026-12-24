-- Dead Reign Sourcebook 6: Hell Followed - S.D.C. by location for the Swimmer
-- Zombie (p.116), Toxic Zombie (p.118) and Vandal Zombie (p.123), 24
-- creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the three creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~792-dead-reign-hell-followed-zombie-locations-d.sql
--
-- Every part the book prints with a figure, in printed order (ordinal), Main
-- Body included; the creature row's own sdc is the same Main Body figure. A
-- repeated part's figure is per part, as printed ("each"), and the count is in
-- its name. The note carries what the one, two and three asterisks mean in the
-- core rulebook (p.36-37). S.D.C. only: no part has M.D.C. Every figure was
-- checked against a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('swimmer-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 116).', 1),
('swimmer-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 116).', 2),
('swimmer-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 116).', 3),
('swimmer-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 116).', 4),
('swimmer-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 116).', 5),
('swimmer-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 116).', 6),
('swimmer-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 116).', 7),
('swimmer-zombie', 'Main Body', '3D6+20', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 116).', 8),
('toxic-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 118).', 1),
('toxic-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 118).', 2),
('toxic-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 118).', 3),
('toxic-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 118).', 4),
('toxic-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 118).', 5),
('toxic-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 118).', 6),
('toxic-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 118).', 7),
('toxic-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 118).', 8),
('vandal-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 123).', 1),
('vandal-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 123).', 2),
('vandal-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 123).', 3),
('vandal-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 123).', 4),
('vandal-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (core p.36) (printed 123).', 5),
('vandal-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 123).', 6),
('vandal-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 123).', 7),
('vandal-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 123).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the three zombies carry 8 locations each' AS assertion, count(*) AS got, 24 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('swimmer-zombie', 'toxic-zombie', 'vandal-zombie');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 24 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('swimmer-zombie', 'toxic-zombie', 'vandal-zombie');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 3 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('swimmer-zombie', 'toxic-zombie', 'vandal-zombie');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~792-dead-reign-hell-followed-zombie-locations-d.sql');
