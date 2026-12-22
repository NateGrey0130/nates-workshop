-- Dead Reign: Hell Followed, five new skills (Chainsaw Combat, Secret Sign Language, three drone skills)
-- 5 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~694-dead-reign-hell-followed-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Dead Reign Sourcebook 6: Hell Followed (2016) prints five new skills: Chainsaw
-- Combat (p.65, cache p066) and Secret Sign Language (p.66, cache p067) among the
-- Dead Rats' special skills, and the Drone Master's Repair/Upgrade Drone,
-- Pilot/Control Drones and Design and Make/Build a Drone from Scratch (p.127,
-- cache p128); page_offset 1, folios read off the cache. The survey's 64/65 for
-- the first two is one page early. Diffed against production on 2026-12-22
-- (catalog-diff.mjs --remote --table skills): all five missing; nearest held rows
-- (Sign Language, Robot Mechanics, Robot Electronics) are different skills.
-- Chainsaw Combat prints no percentage: it is written as a W.P.-shaped row, its
-- +1 strike and +2 disarm conditional on holding a chainsaw, its penalties a note.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Chainsaw Combat', 'Weapon Proficiencies', 0, NULL, 0, '["dead-reign"]', 'import', 'Hell Followed p.65', 'No percentage printed. Trained use of a running chainsaw as a melee weapon: +1 strike, +2 disarm, 3D6+3 damage; still -1 parry, -1 dodge and -1 melee attack per round while wielding it. Untrained users are -1 strike, -3 parry and dodge, lose two melee attacks and get none of the bonuses. Gives a Horror Factor of 14 to humans and 15 to smarter zombies (Thinkers, Mock, Pattern, Fast Attack). A Dead Rat special skill.', NULL, '[{"level":1,"applies_when":"with a chainsaw","combat":{"strike":1,"disarm":2}},{"level":1,"note":"3D6+3 damage with a chainsaw. Trained users are -1 to parry and dodge and -1 melee attack per round while wielding one; Horror Factor 14 to humans, 15 to smarter zombies."}]'),
  ('Secret Sign Language', 'Communications', 72, NULL, 2, '["dead-reign"]', 'import', 'Hell Followed p.66', 'The Dead Rats'' own set of tactical hand signals (stop, wait, silence, attack, spread out, retreat, which weapon to use and similar); not a spelled-out language like Sign Language. Known only to the Dead Rats.', NULL, NULL),
  ('Repair/Upgrade Drone', 'Mechanical', 60, NULL, 4, '["dead-reign"]', 'import', 'Hell Followed p.127', 'Repairing robot drones; a failed roll means the repair failed, did not hold or turned up another problem. Upgrading a drone is at -10%. A Drone Master O.C.C. skill.', NULL, NULL),
  ('Pilot/Control Drones', 'Pilot', 60, NULL, 4, '["dead-reign"]', 'import', 'Hell Followed p.127', 'Calibrating and remotely piloting drones of all kinds by radio or wireless link, guided by video and other onboard sensors. +10% for a drone the character designed or built. A roll is needed for evasive action, stunts and bad weather; a failure loses control momentarily, two in a row crash the drone (1D6x10% salvageable). A Drone Master O.C.C. skill.', NULL, NULL),
  ('Design and Make/Build a Drone from Scratch', 'Mechanical', 46, NULL, 4, '["dead-reign"]', 'import', 'Hell Followed p.127', 'Making, modifying and repairing robot drones from scratch. +30% when building from a kit, repairing an already built or store-bought drone, or working on a familiar type. A failed build does not function: retry after 1D4 days of tweaks or 1D4+4 days of rebuilding. A Drone Master O.C.C. skill.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 5 skills rows are in' AS assertion, count(*) AS got, 5 AS want
  FROM skills WHERE name IN ('Chainsaw Combat', 'Secret Sign Language', 'Repair/Upgrade Drone', 'Pilot/Control Drones', 'Design and Make/Build a Drone from Scratch') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~694-dead-reign-hell-followed-skills.sql');
