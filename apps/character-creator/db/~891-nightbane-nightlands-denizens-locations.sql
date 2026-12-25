-- Nightbane World Book Two: Nightlands - S.D.C. by location for the Slitherers
-- (p.117) and the Emperor Crab (p.119), 6 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the two creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~891-nightbane-nightlands-denizens-locations.sql
--
-- Every part the book prints with a figure, in printed order (ordinal). A
-- repeated part's figure is per part, and the count is in its name. The
-- carapace is the Emperor Crab's own sdc figure. The Slitherers' main body has
-- hit points only, on the creature row. Every figure was read off a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('slitherers-nb', 'Tentacles (3D4)', '1D4x10', NULL, 'Each, for a medium Slitherer; 1D6x10 for a large one, 2D4x10 for a very large one. Size may vary from tentacle to tentacle (printed 117).', 1),
('emperor-crab-nb', 'Legs (8)', '70', NULL, 'Each (printed 119).', 1),
('emperor-crab-nb', 'Eye Stalks (4)', '25', NULL, 'Each. A called shot at -5 to strike (printed 119).', 2),
('emperor-crab-nb', 'Smaller Pincer Arm', '100', NULL, 'Printed 119.', 3),
('emperor-crab-nb', 'Large Pincer Arm', '180', NULL, 'Printed 119.', 4),
('emperor-crab-nb', 'Carapace', '1D4x100+200', NULL, 'Hit points are lost only once this is gone, or on a critical hit to the torso (printed 119).', 5);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the two creatures carry 6 locations' AS assertion, count(*) AS got, 6 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('slitherers-nb', 'emperor-crab-nb');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 6 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('slitherers-nb', 'emperor-crab-nb');
SELECT 'the Carapace matches the creature sdc' AS assertion, count(*) AS got, 1 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Carapace' AND l.sdc = c.sdc AND l.creature_slug = 'emperor-crab-nb';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~891-nightbane-nightlands-denizens-locations.sql');
