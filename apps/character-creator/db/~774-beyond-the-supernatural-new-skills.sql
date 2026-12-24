-- Beyond the Supernatural (1st edition): the 7 skills of printed 37-40 no game held
-- 7 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~774-beyond-the-supernatural-new-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Read off 230 dpi renders of printed 37-40, folios confirmed (a two-up scan:
-- printed F is cache p(floor(F/2)+1)). Diffed against production on 2026-12-23
-- (catalog-diff.mjs --remote --table skills). The survey counted 8 true gaps;
-- Sleight of Hand is held since the Splicers import, so 7 are left. Categories
-- are the catalog's: Psychotherapy sits with Psychology (Medical), Contortionist
-- with Juggling (Physical). Each row is tagged for this game alone.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Swimming Advanced', 'Physical', 0, NULL, 0, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.37', 'Competitive swimming, dives, lifesaving, snorkel and S.C.U.B.A. No percentage of its own: the S.C.U.B.A. it includes is 50% +5% per level (held as SCUBA). Swims 4 x P.S. in yards per melee for 4 x P.E. melees. Also +3D4 to Spd when swimming and +1D6 S.D.C.', NULL, '[{"level":1,"applies_when":"underwater","combat":{"dodge":2}}]'),
  ('Contortionist', 'Physical', 0, NULL, 0, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.39', 'No percentage printed. Dislocates joints to fit very small spaces: folds into a two foot ball or flattens to four inches. One-time +5% to Escape Artist. The book files it under Stage Magic.', '{"combat":{"roll":2}}', NULL),
  ('Race Car', 'Pilot', 55, NULL, 5, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.37', 'Automobiles built for high speed competition, at 200 mph and more.', NULL, NULL),
  ('Space Shuttle', 'Pilot', 50, NULL, 4, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.37', 'The book prints a percentage and no description. A Pilot Advanced skill.', NULL, NULL),
  ('Psychotherapy', 'Medical', 40, NULL, 5, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.38-39', 'Prints two percentages: 40% to recognize and treat a disorder (stored as the base) and 30% to assess a disposition, background or general alignment after half an hour of talk, both +5% per level. Requires Psychology. The book files it under Science.', NULL, NULL),
  ('Journalism', 'Technical', 40, NULL, 4, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.40', 'News writing, editing and reporting for print, radio and television; includes typing. Professional quality as a scholastic skill, talented amateur as a secondary one.', NULL, NULL),
  ('Lore: Ghosts and Faeries', 'Technical', 35, NULL, 5, '["beyond-the-supernatural"]', 'import', 'Beyond the Supernatural (1st edition) p.40', 'Ghosts, haunted places, death cults, necromancy, mediums and near death experiences, as well as faerie folk, goblins, trolls, ogres and the like, in every culture.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 7 skills rows are in' AS assertion, count(*) AS got, 7 AS want
  FROM skills WHERE name IN ('Swimming Advanced', 'Contortionist', 'Race Car', 'Space Shuttle', 'Psychotherapy', 'Journalism', 'Lore: Ghosts and Faeries') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~774-beyond-the-supernatural-new-skills.sql');
