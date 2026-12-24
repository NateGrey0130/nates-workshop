-- Dead Reign Sourcebook 4: Fear the Reaper - S.D.C. by location for the Terror Zombie
-- (creature_locations, migration 095). Sorts after ~749-dead-reign-fear-the-reaper-terror-zombie.sql,
-- which writes the creature these rows belong to; creatures.sdc there is the Main Body figure.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~750-dead-reign-fear-the-reaper-terror-zombie-locations.sql
--
-- Hand-written: scripts/bestiary-sql.mjs does not write creature_locations. Figures as printed: hands, arms
-- and feet on 47, the rest on 48 (cache p048, p049; page_offset 1), read off renders. A location printed
-- with a count is one row whose S.D.C. is for each. The book marks each location with one, two or three
-- asterisks, keyed in the core Dead Reign RPG (printed 36-37): limb, neck/head and main body; each note
-- says which rule applies. Necks are printed 2-4 and heads 2-6; both stand as printed.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('terror-zombie', 'Hands (3-6)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 47).', 1),
('terror-zombie', 'Arms (3-6)', '1D8+6', NULL, 'Each; a called shot (core p.36) (printed 47).', 2),
('terror-zombie', 'Feet (2-6)', '1D6+4', NULL, 'Each; a called shot (core p.36) (printed 47).', 3),
('terror-zombie', 'Legs (2-6)', '2D6+6', NULL, 'Each; a called shot (core p.36) (printed 48).', 4),
('terror-zombie', 'Lower Jaw (1-3)', '1D6+3', NULL, 'Each; a called shot (core p.36) (printed 48).', 5),
('terror-zombie', 'Neck (2-4)', '1D6+10', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 48).', 6),
('terror-zombie', 'Head (2-6)', '2D6+14', NULL, 'Each; a called shot hits only on a natural 17-20 (core p.37) (printed 48). Every head must be destroyed; losing the Mock Zombie''s enrages the rest (printed 47).', 7),
('terror-zombie', 'Main Body', '4D6+20', NULL, 'At zero its A.R., attacks, combat bonuses, P.S. and Spd halve and damage goes to Hit Points (core p.37) (printed 48).', 8);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the Terror Zombie carries 8 locations' AS assertion, count(*) AS got, 8 AS want
  FROM creature_locations WHERE creature_slug = 'terror-zombie';
SELECT 'its Main Body equals its creature''s sdc' AS assertion, count(*) AS got, 1 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
  WHERE l.creature_slug = 'terror-zombie' AND l.location = 'Main Body' AND l.sdc = c.sdc;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~750-dead-reign-fear-the-reaper-terror-zombie-locations.sql');
