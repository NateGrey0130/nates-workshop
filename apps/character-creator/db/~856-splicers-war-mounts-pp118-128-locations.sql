-- Splicers - M.D.C. by location for the Grendel (p.118), Mega-Horse (p.122),
-- Leviathan (p.123), Strider (p.125) and Zephyr (p.127), 39 creature_locations
-- rows (migration 095). The Horse is an S.D.C. animal and prints no locations.
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~856-splicers-war-mounts-pp118-128-locations.sql
--
-- Every part the book prints with a figure, in printed order (ordinal), Main
-- Body included; the creature row's own mdc is the same Main Body figure. A
-- repeated part's figure is per part, and the count is in its name. Every
-- figure was read off a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('splicers-grendel', 'Gore Cannons (2)', NULL, '70', 'Each; shoulders. A called shot at -3 to strike (printed 118).', 1),
('splicers-grendel', 'Upper Arms/Shoulders (2)', NULL, '120', 'Each (printed 118).', 2),
('splicers-grendel', 'Forearms (2)', NULL, '190', 'Each (printed 118).', 3),
('splicers-grendel', 'Legs (2)', NULL, '200', 'Each (printed 118).', 4),
('splicers-grendel', 'Tentacle Harpoons (2)', NULL, '60', 'Each. A called shot at -3 to strike (printed 118).', 5),
('splicers-grendel', 'Bone Forearm Blades (6)', NULL, '80', 'Each; three per arm. A called shot at -3 to strike (printed 118).', 6),
('splicers-grendel', 'Hands (2)', NULL, '75', 'Each. A called shot at -3 to strike (printed 118).', 7),
('splicers-grendel', 'Feet (2)', NULL, '90', 'Each. A called shot at -3 to strike (printed 118).', 8),
('splicers-grendel', 'Head and Sensory Hood', NULL, '260', 'A called shot at -3 to strike. At zero: no optics or sensors, 20% speed, half the attacks counting the rider''s, no bonuses from the animal; the rider can still fight the body for up to 18 hours but is exposed from the waist up (printed 118).', 9),
('splicers-grendel', 'Main Body', NULL, '420', 'At zero the War Mount is destroyed (printed 118).', 10),
('splicers-mega-horse', 'Front Legs (2)', NULL, '2D10+30', 'Per leg; the page does not say "each" (printed 122).', 1),
('splicers-mega-horse', 'Hind Legs (2)', NULL, '3D10+40', 'Per leg; the page does not say "each" (printed 122).', 2),
('splicers-mega-horse', 'Head', NULL, '3D10+70', 'Printed 122.', 3),
('splicers-mega-horse', 'Main Body', NULL, '2D6x10+50', 'Printed 122.', 4),
('splicers-leviathan', 'Bio-Energy Cannons (2)', NULL, '160', 'Each (printed 123).', 1),
('splicers-leviathan', 'Armored Back Hatches (2)', NULL, '200', 'Each (printed 123).', 2),
('splicers-leviathan', 'Large Forearm Pincers (2)', NULL, '260', 'Each (printed 123).', 3),
('splicers-leviathan', 'Acid Pustules (20)', NULL, '3', 'Each. A called shot at -3 to strike (printed 123).', 4),
('splicers-leviathan', 'Legs (4)', NULL, '190', 'Each. A called shot at -3 to strike (printed 123).', 5),
('splicers-leviathan', 'Eye Stalks (6)', NULL, '30', 'Each; retractable. A called shot at -3 to strike. With all six gone: no optics or sensors, and speed, attacks and all bonuses are halved (printed 123).', 6),
('splicers-leviathan', 'Head/Maw Area', NULL, '380', 'At zero: no optics or sensors, 20% speed, three attacks in all counting the rider''s, no bonuses from the animal; the rider can still fire its weapons and walk it for up to 12 hours (printed 123).', 7),
('splicers-leviathan', 'Main Body', NULL, '750', 'At zero the War Mount dies (printed 123).', 8),
('splicers-strider', 'Shoulders and Spike Launchers (4)', NULL, '100', 'Each (printed 125).', 1),
('splicers-strider', 'Forelimbs (4)', NULL, '80', 'Each. A called shot at -3 to strike (printed 125).', 2),
('splicers-strider', 'Legs (2)', NULL, '220', 'Each (printed 125).', 3),
('splicers-strider', 'Foot Sickle Talons (2)', NULL, '50', 'Each; large. A called shot at -3 to strike (printed 125).', 4),
('splicers-strider', 'Tusk Spears (2)', NULL, '20', 'Each; head. A called shot at -3 to strike (printed 125).', 5),
('splicers-strider', 'Head', NULL, '180', 'At zero: no optics or sensors, and speed, attacks and all bonuses are halved (printed 125).', 6),
('splicers-strider', 'Main Body', NULL, '280', 'At zero the War Mount dies (printed 125).', 7),
('splicers-strider', 'Rider''s War Saddle', NULL, '100', 'Printed 125.', 8),
('splicers-zephyr', 'Heat Projector Weapon Tail', NULL, '140', 'A called shot at -3 to strike (printed 127).', 1),
('splicers-zephyr', 'Armored Wing Cases (2)', NULL, '120', 'Each (printed 127).', 2),
('splicers-zephyr', 'Main Flight Wings (2)', NULL, '100', 'Each; large (printed 127).', 3),
('splicers-zephyr', 'Secondary Wings (2)', NULL, '50', 'Each; small. A called shot at -3 to strike (printed 127).', 4),
('splicers-zephyr', 'Forelimb Light Bore Cannons (2)', NULL, '100', 'Each. A called shot at -3 to strike (printed 127).', 5),
('splicers-zephyr', 'Legs (4)', NULL, '120', 'Each. A called shot at -3 to strike (printed 127).', 6),
('splicers-zephyr', 'Head', NULL, '220', 'At zero: no optics or sensors, half speed and attacks, no bonuses from the animal; the rider can still fly it and fire its weapons for up to 8 hours (printed 127-128).', 7),
('splicers-zephyr', 'Main Body', NULL, '290', 'At zero the War Mount is destroyed (printed 127-128).', 8),
('splicers-zephyr', 'Rider''s War Saddle', NULL, '100', 'Printed 127.', 9);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the five mounts carry 39 locations' AS assertion, count(*) AS got, 39 AS want
  FROM creature_locations WHERE mdc IS NOT NULL AND creature_slug IN ('splicers-grendel', 'splicers-mega-horse', 'splicers-leviathan', 'splicers-strider', 'splicers-zephyr');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 39 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('splicers-grendel', 'splicers-mega-horse', 'splicers-leviathan', 'splicers-strider', 'splicers-zephyr');
SELECT 'the Main Body matches the creature mdc' AS assertion, count(*) AS got, 5 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Main Body' AND l.mdc = c.mdc AND l.creature_slug IN ('splicers-grendel', 'splicers-mega-horse', 'splicers-leviathan', 'splicers-strider', 'splicers-zephyr');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~856-splicers-war-mounts-pp118-128-locations.sql');
