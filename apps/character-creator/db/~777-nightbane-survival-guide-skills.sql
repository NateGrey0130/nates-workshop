-- Nightbane Survival Guide: three new skills (printed 57-59)
-- 3 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~777-nightbane-survival-guide-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Nightbane Survival Guide (2009) prints 42 skills on p.54-60 (cache p055-p061,
-- page_offset 1; folios 54, 57, 58 and 60 read off 110 dpi renders). Diffed
-- against production on 2026-12-23 (catalog-diff.mjs --remote --table skills,
-- 576 rows): 39 held, 3 MISSING. Hand-checked against the nearest rows:
--   Netwise - no held row; Computer Hacking and Streetwise are other skills.
--   Construction - no held row; Carpentry, Trap Construction and Tracked &
--     Construction Vehicles are other skills.
--   Lore: Factions - no held row; Lore: Nightbane is a different skill.
-- The survey of 2026-12-20 counted a fourth, Business & Finance. Dead Reign's
-- ~685 has since added it at the same 35% +5%, so it is tagged with the other
-- held rows in the next script and gets no row here.

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Netwise', 'Rogue', 20, NULL, 4, '["nightbane"]', 'import', 'Nightbane Survival Guide p.57', 'Requires Computer Operation. Finds sites, hidden boards, databases and free software on the Internet in half the time of Research or less, but the information is likelier to be partly wrong (1D4x10%). +10% to Research, +5% to any Lore skill and to Computer Hacking. 1D8 online contacts, set by the G.M. and player.', NULL, NULL),
  ('Construction', 'Technical', 30, NULL, 5, '["nightbane"]', 'import', 'Nightbane Survival Guide p.58', 'Building simple structures, roads and bridges: carpentry, welding, riveting, concrete, drywall, insulation, basic wiring and plumbing, and common tools. Heavy machinery is Tracked & Construction Vehicles.', NULL, NULL),
  ('Lore: Factions', 'Technical', 30, NULL, 5, '["nightbane"]', 'import', 'Nightbane Survival Guide p.59', 'The well-known Nightbane factions, a little about the Nightbane, and passing knowledge of the NSB and similar agencies. Small local factions are known only to someone living where they operate.', NULL, NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 3 skills rows are in' AS assertion, count(*) AS got, 3 AS want
  FROM skills WHERE name IN ('Netwise', 'Construction', 'Lore: Factions') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~777-nightbane-survival-guide-skills.sql');
