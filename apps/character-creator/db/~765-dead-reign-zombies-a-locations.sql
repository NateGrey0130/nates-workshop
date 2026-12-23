-- Dead Reign core rulebook - S.D.C. by location for the Sloucher (p.39), Crawler
-- (p.40), Fast Attack Zombie (p.43) and Flesh-Eating Zombie (p.46),
-- 32 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the four creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~765-dead-reign-zombies-a-locations.sql
--
-- Every part the book prints, in printed order (ordinal), Main Body included;
-- the creature row's own sdc is the same Main Body figure. A paired part's
-- figure is per limb, as printed ("each"). The Crawler prints Feet and Legs as
-- not applicable; they are kept, S.D.C. NULL, as the Sewer Crawler's are. The
-- note carries what the book's one, two and three asterisks mean (p.36-37).
-- S.D.C. only: no part has M.D.C. Every figure was checked against a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('sloucher', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 39).', 1),
('sloucher', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (p.36) (printed 39).', 2),
('sloucher', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 39).', 3),
('sloucher', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (p.36) (printed 39).', 4),
('sloucher', 'Lower Jaw', '1D6+3', NULL, 'A called shot (p.36) (printed 39).', 5),
('sloucher', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 39).', 6),
('sloucher', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 39).', 7),
('sloucher', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 39).', 8),
('crawler', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 40).', 1),
('crawler', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (p.36) (printed 40).', 2),
('crawler', 'Feet', NULL, NULL, 'Not applicable: it has lost its lower body or legs (printed 40).', 3),
('crawler', 'Legs', NULL, NULL, 'Not applicable: it has lost its lower body or legs (printed 40).', 4),
('crawler', 'Lower Jaw', '1D6+3', NULL, 'A called shot (p.36) (printed 40).', 5),
('crawler', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 40).', 6),
('crawler', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 40).', 7),
('crawler', 'Main Body', '1D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 40).', 8),
('fast-attack-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 43).', 1),
('fast-attack-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (p.36) (printed 43).', 2),
('fast-attack-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 43).', 3),
('fast-attack-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (p.36) (printed 43).', 4),
('fast-attack-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (p.36) (printed 43).', 5),
('fast-attack-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 43).', 6),
('fast-attack-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 43).', 7),
('fast-attack-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 43).', 8),
('flesh-eating-zombie', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 46).', 1),
('flesh-eating-zombie', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (p.36) (printed 46).', 2),
('flesh-eating-zombie', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (p.36) (printed 46).', 3),
('flesh-eating-zombie', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (p.36) (printed 46).', 4),
('flesh-eating-zombie', 'Lower Jaw', '1D6+3', NULL, 'A called shot (p.36) (printed 46).', 5),
('flesh-eating-zombie', 'Neck', '1D6+10', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 46).', 6),
('flesh-eating-zombie', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (p.37) (printed 46).', 7),
('flesh-eating-zombie', 'Main Body', '3D6+30', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (p.37) (printed 46).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the four zombies carry 8 locations each' AS assertion, count(*) AS got, 32 AS want
  FROM creature_locations WHERE creature_slug IN ('sloucher', 'crawler', 'fast-attack-zombie', 'flesh-eating-zombie');
SELECT 'and 30 of them print an S.D.C.' AS assertion, count(*) AS got, 30 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('sloucher', 'crawler', 'fast-attack-zombie', 'flesh-eating-zombie');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 32 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug WHERE l.creature_slug IN ('sloucher', 'crawler', 'fast-attack-zombie', 'flesh-eating-zombie');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 4 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('sloucher', 'crawler', 'fast-attack-zombie', 'flesh-eating-zombie') AND l.location = 'Main Body' AND l.sdc = c.sdc;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~765-dead-reign-zombies-a-locations.sql');
