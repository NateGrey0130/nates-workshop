-- Dead Reign Sourcebook 6: Hell Followed - S.D.C. by location for the Armored
-- Brute (p.87), Cannibal Muncher (p.92) and Dead Mound Giant (p.95),
-- 26 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the three creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~786-dead-reign-hell-followed-zombie-locations-a.sql
--
-- Every part the book prints, in printed order (ordinal), Main Body included;
-- the creature row's own sdc is the same Main Body figure. A repeated part's
-- figure is per part, as printed ("each"), and the count is in its name. The
-- note carries what the one, two and three asterisks mean in the core rulebook
-- (p.36-37). The Dead Mound Giant's giant head and giant arm print no asterisk.
-- S.D.C. only: no part has M.D.C. Every figure was checked against a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('armored-brute', 'Hands (2)', '1D6+4', NULL, 'Each, before armor; a called shot (core p.36) (printed 87).', 1),
('armored-brute', 'Arms (2)', '1D8+8', NULL, 'Each, before armor; a called shot (core p.36) (printed 87).', 2),
('armored-brute', 'Feet (2)', '1D6+6', NULL, 'Each, before armor; a called shot (core p.36) (printed 87).', 3),
('armored-brute', 'Legs (2)', '2D6+10', NULL, 'Each, before armor; a called shot (core p.36) (printed 87).', 4),
('armored-brute', 'Lower Jaw', '1D6+5', NULL, 'Before armor; a called shot (core p.36) (printed 87).', 5),
('armored-brute', 'Neck', '1D6+12', NULL, 'Before armor; a called shot hits only on a natural 17-20 (core p.37) (printed 87).', 6),
('armored-brute', 'Head', '2D6+16', NULL, 'Before any helmet, which adds 15 to 50 (printed 89); a called shot hits only on a natural 17-20 (core p.37) (printed 87).', 7),
('armored-brute', 'Main Body', '3D6+40', NULL, 'Before armor, whose own S.D.C. is lost first (printed 88). At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 87).', 8),
('cannibal-muncher', 'Hands (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 92).', 1),
('cannibal-muncher', 'Arms (2)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 92).', 2),
('cannibal-muncher', 'Feet (2)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 92).', 3),
('cannibal-muncher', 'Legs (2)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 92).', 4),
('cannibal-muncher', 'Lower Jaw', '1D6+5', NULL, 'A called shot (core p.36) (printed 92).', 5),
('cannibal-muncher', 'Neck', '1D6+12', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 92).', 6),
('cannibal-muncher', 'Head', '2D6+14', NULL, 'A called shot hits only on a natural 17-20 (core p.37) (printed 92).', 7),
('cannibal-muncher', 'Main Body', '3D6+32', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 92).', 8),
('dead-mound-giant', 'Human-Sized Hands and Arms (2D6)', '1D6+1', NULL, 'Each; a called shot (core p.36) (printed 95).', 1),
('dead-mound-giant', 'Feet (2D6)', '1D6', NULL, 'Each; a called shot (core p.36) (printed 95).', 2),
('dead-mound-giant', 'Other Legs (2D4)', '2D6+4', NULL, 'Each; a called shot (core p.36) (printed 95).', 3),
('dead-mound-giant', 'Necks (2D4)', '1D6+6', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 95).', 4),
('dead-mound-giant', 'Human-Sized Heads (3D6)', '2D6+5', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 95).', 5),
('dead-mound-giant', 'Human-Sized Faces (6D6)', '2D6+2', NULL, 'Each, and besides the heads; a called shot hits only on a natural 17-20 (core p.37) (printed 95).', 6),
('dead-mound-giant', 'Biting or Moaning Mouths (1D6)', '1D6+1', NULL, 'Each, human-sized; a called shot hits only on a natural 17-20 (core p.37) (printed 95).', 7),
('dead-mound-giant', 'Giant Head', '5D6x10+120', NULL, 'Needs no called shot: the attacker only says it is the target. Once destroyed, the body cannot move and the smaller heads fight on separately (printed 95).', 8),
('dead-mound-giant', 'Giant Hand and Arm', '3D6x10+100', NULL, 'Typically one, sometimes two. Regrows in 1D4+2 months by absorbing zombies or corpses (printed 95).', 9),
('dead-mound-giant', 'Main Body', '1D4x100+400', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 95). Double this and every figure above for a truly massive one.', 10);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the three zombies carry 8, 8 and 10 locations' AS assertion, count(*) AS got, 26 AS want
  FROM creature_locations WHERE sdc IS NOT NULL AND creature_slug IN ('armored-brute', 'cannibal-muncher', 'dead-mound-giant');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 26 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('armored-brute', 'cannibal-muncher', 'dead-mound-giant');
SELECT 'the Main Body matches the creature sdc' AS assertion, count(*) AS got, 3 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Main Body' AND l.sdc = c.sdc AND l.creature_slug IN ('armored-brute', 'cannibal-muncher', 'dead-mound-giant');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~786-dead-reign-hell-followed-zombie-locations-a.sql');
