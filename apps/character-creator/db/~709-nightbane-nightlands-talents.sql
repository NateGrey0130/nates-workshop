-- Nightbane World Book Two: Nightlands - one Nightbane Talent (printed 142-143).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~709-nightbane-nightlands-talents.sql
--
-- The book's New Nightbane Talents section (printed 142-143) prints six Talents.
-- Five of them (Animate Shadow, Darkbonds, Remove Facade, Shadows of Fear,
-- Shadow Storm) are already held from Rifts Conversion Book 3: Dark Conversions
-- (~622-dark-conversions-talents.sql), and a --remote read on 2026-12-22 found
-- both of their costs agree with this book (15/12, 8/6, 15/20, 5/4, 10/4).
-- They are left untouched, per the survey's ruling: a held row this book
-- reprints is not re-cited. The one row below is the gap: a --remote read of
-- talents on 2026-12-22 held no name like Mark, Stigma or Curse, and its nearest
-- in kind, the Elite Talent Bloodbath (also Stigmata-gated), is a different
-- Talent from the core book.
--
-- Hand-written in the shape of ~622-dark-conversions-talents.sql, because
-- scripts/rows-sql.mjs does not write the talents table.
--
-- Printed page = cache page - 1 (page_offset 1). The Talent's heading is listed
-- on printed 142 and its entry is on printed 143 (cache p144), read off the
-- text layer; its figures (10, 10, 20, 3D6, 15, 200 feet, third level) carry no
-- substituted digit.
--
-- COSTS: acquire_ppe 10 is the permanent price; ppe 10 the activation minimum
-- (against humans and other non-supernatural targets) and ppe_note the
-- supernatural price. The book's general note on printed 142 gives a Talent a
-- duration of one minute per level unless it says otherwise; this one says so.

INSERT INTO talents
  (name, tier, acquire_ppe, ppe, ppe_note, min_character_level, form_required, prerequisite,
   source, source_book, system, range, duration, saving_throw, description, variant_note)
VALUES
  ('Mark of the Nightbane', 'elite', 10, 10, '20 against supernatural beings', 3, 'morphus', 'At least one characteristic from the Stigmata Table', 'import', 'Nightlands p.143', 'nightbane', 'Up to 200 feet (61 m)', 'One minute per level of experience', 'Vs magic; humans and other non-supernatural targets also save vs Horror Factor 15', 'Curses one victim with the Nightbane''s own Stigmata: on a failed save the deformity breaks out on the victim''s body, dealing 3D6 damage as it appears and leaving him in agony for the duration (no initiative, -3 to all combat actions, -20% on all skills). Only one victim can carry the mark at a time, and an individual can be marked only once.', NULL);

-- Read the result back. This batch asserts its OWN rows and nothing else.
SELECT 'one Nightlands Talent, Elite and nightbane' AS assertion, count(*) AS got, 1 AS want
  FROM talents WHERE system = 'nightbane' AND source_book = 'Nightlands p.143'
   AND name = 'Mark of the Nightbane' AND tier = 'elite';

SELECT 'gated: level 3, Morphus, a Stigmata characteristic' AS assertion, count(*) AS got, 1 AS want
  FROM talents WHERE source_book = 'Nightlands p.143' AND min_character_level = 3
   AND form_required = 'morphus' AND prerequisite LIKE '%Stigmata%';

SELECT 'priced 10 to acquire, 10 to activate' AS assertion, count(*) AS got, 1 AS want
  FROM talents WHERE source_book = 'Nightlands p.143' AND acquire_ppe = 10 AND ppe = 10 AND length(description) > 140;

SELECT 'the five reprinted Talents still cite Dark Conversions' AS assertion, count(*) AS got, 5 AS want
  FROM talents WHERE system = 'nightbane' AND source_book LIKE 'Rifts Conversion Book 3: Dark Conversions p.%'
   AND name IN ('Animate Shadow', 'Darkbonds', 'Remove Facade', 'Shadows of Fear', 'Shadow Storm');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~709-nightbane-nightlands-talents.sql');
