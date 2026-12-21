-- Dead Reign: eleven skills no game held (Reaper skills, five list gaps, Munitions Expert, Field Armorer)
-- 11 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~685-dead-reign-new-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Genetics', 'Science', 30, NULL, 3, '["dead-reign"]', 'import', 'Dead Reign p.194, 210', 'DNA, RNA and gene behaviour; predicts a creature''s anatomy and biology from an analysed blood sample. Requires Mathematics: Advanced, Chemistry and Biology.', NULL, NULL),
  ('Parapsychology', 'Science', 30, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.194, 210', 'Scientific investigation and testing of ESP, mind powers and paranormal or supernatural claims. Requires Biology, Psychology and Literacy.', NULL, NULL),
  ('Business & Finance', 'Technical', 35, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.194, 211', 'Business, management, banking and finance: set up and run a small business, write proposals and reports. Requires Literacy and Basic Mathematics.', NULL, NULL),
  ('Technical Writing', 'Technical', 30, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.194, 212', 'Writing manuals, documentation, procedures, proposals and technical papers for professionals.', NULL, NULL),
  ('Skateboard', 'Pilot', 40, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.194, 214', 'Riding, jumps and stunts; triples running speed while riding; snowboard at -10%. +2 dodge and +1 roll with impact while riding. Scroungers get +10% when they select it.', NULL, NULL),
  ('Lore: Zombies', 'Technical', 30, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.77', 'Zombie abilities, behaviour, strengths, weaknesses and the best ways to fight and destroy them. Reapers +30%.', NULL, NULL),
  ('Lore: Death Cults', 'Technical', 16, NULL, 4, '["dead-reign"]', 'import', 'Dead Reign p.77', 'What is known of Death Cults, their priests, followers, rituals and goals; basic knowledge of Retro-Savages. Reapers +20%.', NULL, NULL),
  ('Motorcycle Combat', 'Pilot', 0, NULL, 0, '["dead-reign"]', 'import', 'Dead Reign p.76-77', 'No percentage printed. Expert combat riding and stunts; no penalty to strike with a one-handed weapon while riding; two-handed weapons -2 strike and -10% to piloting checks; -30% piloting for a wheel-off-the-ground maneuver without both hands on the bike. A Reaper O.C.C. skill.', NULL, NULL),
  ('Motorcycle Mechanics', 'Mechanical', 40, NULL, 4, '["dead-reign"]', 'import', 'Dead Reign p.77', 'Advanced motorcycle repair, design and modification; can adapt or fabricate parts; 75% to identify a motorcycle or its parts by sight. Reapers +12%.', NULL, NULL),
  ('Munitions Expert', 'Mechanical', 40, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.193, 202', 'Maintain, repair and modify small arms, make special ammunition, arrows and basic metal items, repair up to 20 S.D.C. of body armor, mount guns on vehicles; simple traps at -10%. Automatically gets Basic Mechanics at 30% +5% per level.', NULL, NULL),
  ('Field Armorer', 'Military', 40, NULL, 5, '["dead-reign"]', 'import', 'Dead Reign p.193, 204', 'Printed as Armorer/Field Armorer. Maintain, repair and modify infantry small arms, repair up to 20 S.D.C. of body armor, mount machine-guns and rocket launchers on vehicles, sharpen blades, make arrows and basic metal items. Automatically gets Basic Mechanics at 30% +5% per level.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 11 skills rows are in' AS assertion, count(*) AS got, 11 AS want
  FROM skills WHERE name IN ('Genetics', 'Parapsychology', 'Business & Finance', 'Technical Writing', 'Skateboard', 'Lore: Zombies', 'Lore: Death Cults', 'Motorcycle Combat', 'Motorcycle Mechanics', 'Munitions Expert', 'Field Armorer') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~685-dead-reign-new-skills.sql');
