-- Beyond the Supernatural (1st edition): Suggestion (Hypnosis)
-- 1 psionic_powers row.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~805-beyond-the-supernatural-suggestion.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Read off renders of printed 78 and 90, folios confirmed (a two-up scan:
-- printed F is cache p(floor(F/2)+1)). Diffed against production on 2026-12-23
-- (catalog-diff.mjs --remote --table psionic_powers --compare isp). A new row by
-- Nate's ruling of 2026-12-20, not an alias of Hypnotic Suggestion (Super, 6
-- I.S.P.) or Hypnosis/Mesmerism (Heroes Unlimited). The book prints it twice: on
-- the Healer list (p.78, which refers to the Sensitive text) and on the
-- Sensitive list (p.90). A name is one row, so both prices are on it: isp is the
-- minimum, 2, and the category is the list that prints that price and the text.

INSERT OR IGNORE INTO psionic_powers (name, category, isp, isp_note, variant_note, source, source_book, system, range, duration, saving_throw, description, min_tier) VALUES
  ('Suggestion (Hypnosis)', 'Sensitive', 2, '2 per idea as a Sensitive power; 4 per idea as a Healer power', NULL, 'import', 'Beyond the Supernatural (1st edition) p.78, p.90', 'beyond-the-supernatural', 'Sensitive: 12ft (3.6m), with eye contact. Healer: 10ft (3.0m), with eye contact.', 'Varies by circumstance and subject. Sensitive: rarely over a few hours. Healer: rarely over an hour or two.', 'Standard', 'A psychic form of simple hypnosis. It can calm someone, put a person or animal into a light sleep, help a subject concentrate or remember, plant a simple idea worked into a remark, or make the victim imagine sounds and images. It does not control the subject or make them obey. The cost is paid for each idea or attempt; a successful save means the idea does not take, and the psychic may pay again to retry. The Healer version works the same way but first needs one melee (15 seconds) of meditation.', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 psionic_powers rows are in' AS assertion, count(*) AS got, 1 AS want
  FROM psionic_powers WHERE name IN ('Suggestion (Hypnosis)') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~805-beyond-the-supernatural-suggestion.sql');
