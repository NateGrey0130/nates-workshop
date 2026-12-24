-- Splicers - M.D.C. by location for the Behemoth (p.111), Dracos (p.113) and
-- Gorehound (p.117), 26 creature_locations rows (migration 095).
--
-- One-off data script, run once per environment. NOT a migration. It sorts
-- after the bestiary script that writes the three creatures, because each row
-- references creatures(slug).
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~844-splicers-war-mounts-pp109-118-locations.sql
--
-- Every part the book prints with a figure, in printed order (ordinal), Main
-- Body included; the creature row's own mdc is the same Main Body figure. A
-- repeated part's figure is per part, as printed ("each"), and the count is in
-- its name. The Behemoth's horns are one printed line with two figures, stored
-- as two rows. Every figure was read off a render.

INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES
('splicers-behemoth', 'Back-Mounted Casting Guns (6)', NULL, '110', 'Each (printed 111).', 1),
('splicers-behemoth', 'Shoulder Plating and Organic Rocket Launchers (2)', NULL, '180', 'Each (printed 111).', 2),
('splicers-behemoth', 'Front Legs (2)', NULL, '210', 'Each (printed 111).', 3),
('splicers-behemoth', 'Hind Legs (2)', NULL, '290', 'Each (printed 111).', 4),
('splicers-behemoth', 'Feet/Hands (4)', NULL, '120', 'Each. A called shot at -3 to strike (printed 111).', 5),
('splicers-behemoth', 'Large Horn', NULL, '110', 'A called shot at -3 to strike (printed 111).', 6),
('splicers-behemoth', 'Small Horn', NULL, '60', 'A called shot at -3 to strike (printed 111).', 7),
('splicers-behemoth', 'Forehead Lights (2)', NULL, '15', 'Each. A called shot at -3 to strike (printed 111).', 8),
('splicers-behemoth', 'Eyes (6)', NULL, '10', 'Each; side of the head, near the mouth. A called shot at -3 to strike (printed 111).', 9),
('splicers-behemoth', 'Head', NULL, '320', 'At zero: no optics or sensors, 10% speed, three attacks in all counting the rider''s, no bonuses from the animal; the rider can still fire its weapons and walk it for up to 12 hours (printed 111).', 10),
('splicers-behemoth', 'Main Body', NULL, '680', 'At zero the War Mount dies (printed 111).', 11),
('splicers-behemoth', 'Rider''s War Saddle', NULL, '100', 'A called shot at -3 to strike. Must be destroyed before the rider can be hit (printed 111).', 12),
('splicers-dracos', 'Tail', NULL, '340', 'Long (printed 113).', 1),
('splicers-dracos', 'Troop Carrier Clamps (12)', NULL, '9', 'Each. A called shot at -3 to strike (printed 113).', 2),
('splicers-dracos', 'Clawed Feet (6)', NULL, '110', 'Each. A called shot at -3 to strike (printed 113).', 3),
('splicers-dracos', 'Legs (6)', NULL, '260', 'Each (printed 113).', 4),
('splicers-dracos', 'Wings (2)', NULL, '250', 'Each. Losing one makes flight impossible (printed 113).', 5),
('splicers-dracos', 'Necks (3)', NULL, '250', 'Each; long (printed 113).', 6),
('splicers-dracos', 'Head Horns (3)', NULL, '30', 'Each. A called shot at -3 to strike (printed 113).', 7),
('splicers-dracos', 'Heads (3)', NULL, '210', 'Each; heavily reinforced. A called shot at -2 to strike. Each lost head costs one attack; with all three gone: no optics or sensors, no flight, 10% speed, three attacks in all counting the rider''s, no bonuses from the animal; the rider can still fire its weapons and walk it for up to 12 hours (printed 113).', 8),
('splicers-dracos', 'Main Body', NULL, '880', 'At zero the War Mount dies (printed 113).', 9),
('splicers-dracos', 'Rider''s War Saddle', NULL, '100', 'Must be destroyed before the rider can be hit (printed 113).', 10),
('splicers-gorehound', 'Front Legs (2)', NULL, '3D8+40', 'Each. A called shot at -3 to strike (printed 117).', 1),
('splicers-gorehound', 'Hind Legs (2)', NULL, '4D8+60', 'Each. A called shot at -3 to strike (printed 117).', 2),
('splicers-gorehound', 'Head', NULL, '4D10+100', 'Destroying it kills the Gorehound (printed 117).', 3),
('splicers-gorehound', 'Main Body', NULL, '4D10+180+PE', 'At zero the Gorehound dies (printed 117).', 4);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'the three mounts carry 26 locations' AS assertion, count(*) AS got, 26 AS want
  FROM creature_locations WHERE mdc IS NOT NULL AND creature_slug IN ('splicers-behemoth', 'splicers-dracos', 'splicers-gorehound');
SELECT 'each location belongs to a creature row' AS assertion, count(*) AS got, 26 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.creature_slug IN ('splicers-behemoth', 'splicers-dracos', 'splicers-gorehound');
SELECT 'the Main Body matches the creature mdc' AS assertion, count(*) AS got, 3 AS want
  FROM creature_locations l JOIN creatures c ON c.slug = l.creature_slug
 WHERE l.location = 'Main Body' AND l.mdc = c.mdc AND l.creature_slug IN ('splicers-behemoth', 'splicers-dracos', 'splicers-gorehound');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~844-splicers-war-mounts-pp109-118-locations.sql');
