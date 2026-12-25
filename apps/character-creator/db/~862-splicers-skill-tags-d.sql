-- Splicers: tag the three held Wilderness skills described on printed 203 with
-- this game's system, and carry this game's Spelunking figure.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~862-splicers-skill-tags-d.sql
--
-- Skin & Prepare Animal Hides, Spelunking and Track & Trap Animals are on the
-- skill list of printed 189 and described on printed 203 (cache p204). The
-- batches ~758 (printed 195-202) and ~767 (the W.P.s of 203-206) each stopped
-- short of them, so a Splicer could not take them: the Hunter/Trapper and
-- Outdoorsman skill programs name them between them, and "Wilderness: Any" should.
--
-- Read on production 2026-12-25: Skin & Prepare Animal Hides 30/5 and Track &
-- Trap Animals 20/5 match this book (20%/30% +5%), so they get the tag only.
-- Spelunking is held at 35/5 and this book prints 40/5: that figure goes in
-- skill_system_bases, for this game only. Production wins for every other game.
--
-- Sorted after zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which sets systems on a
-- clean build, so this tag is not undone by a rebuild.
--
-- Guarded: only a non-NULL array lacking "splicers" is touched, and the
-- skill_system_bases row is INSERT OR IGNORE on (skill_name, system). A re-run
-- is a no-op.

UPDATE skills SET systems = json_insert(systems, '$[#]', 'splicers')
 WHERE systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"splicers"') = 0
   AND name IN ('Skin & Prepare Animal Hides', 'Spelunking', 'Track & Trap Animals');

INSERT OR IGNORE INTO skill_system_bases (skill_name, system, base, per_level, note, source_book)
SELECT name, 'splicers', 40, 5, NULL, 'Splicers p.203'
  FROM skills WHERE name = 'Spelunking';

-- Read the result back.
SELECT 'the three Wilderness skills of printed 203 carry splicers' AS assertion,
       count(*) AS got, 3 AS want
  FROM skills
 WHERE name IN ('Skin & Prepare Animal Hides', 'Spelunking', 'Track & Trap Animals')
   AND (systems IS NULL OR instr(systems, '"splicers"') > 0);

SELECT 'Spelunking is 40 +5 in splicers' AS assertion, count(*) AS got, 1 AS want
  FROM skill_system_bases
 WHERE system = 'splicers' AND skill_name = 'Spelunking' AND base = 40 AND per_level = 5;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~862-splicers-skill-tags-d.sql');
