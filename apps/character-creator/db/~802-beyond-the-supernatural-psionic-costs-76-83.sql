-- Beyond the Supernatural (1st edition): the I.S.P. schedules of the held
-- psychic powers described on printed 76-83.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~802-beyond-the-supernatural-psionic-costs-76-83.sql
--
-- Every figure was read off a render, folios confirmed (a two-up scan: printed
-- F is cache p(floor(F/2)+1)). Diffed against production on 2026-12-23
-- (catalog-diff.mjs --remote --table psionic_powers --compare isp): 30 of the
-- 32 names match and none disagrees on the number. Impervious to Fire/Heat
-- (p.80) is the held Impervious to Fire, and Suggestion (Hypnosis) is ~801.
--
-- Five powers print a variable cost where the held row has a bare number and
-- no isp_note. Each gets this game's row: isp the minimum, isp_note the
-- schedule. The held rows are not touched.
--
-- No row where the held row already says the same: Electrokinesis (2-4 by
-- ability), Hydrokinesis (2-5), Pyrokinesis (2-25), Induce Pain (2 per
-- minute), Meditation (none). Mind Block's 4 is one price per use, whatever
-- the wording. Death Trance is 1 here, as a Physical power (p.78), which is
-- the held price.
--
-- Two places where the book argues with itself. Levitation's I.S.P. line has
-- large objects at 6 per 10 pounds; its text has 6 plus 1 per 10 pounds beyond
-- 20 and works 125 pounds out at 17, which only the text's rule gives, so the
-- text is stored. Total Recall's line says 2 and its text 3 per block; both
-- are kept.
--
-- INSERT OR IGNORE on the (power_name, system) key. A re-run is a no-op.

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Bio-Manipulation (the evil eye)', 'beyond-the-supernatural', 10, '10 per effect; +6 per extra 4D4 minutes',
       'Seven effects, each on one victim per attack.',
       'Beyond the Supernatural (1st edition) p.78'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Bio-Manipulation (the evil eye)');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Ectoplasm', 'beyond-the-supernatural', 6, '6 vapor, 12 solid', NULL,
       'Beyond the Supernatural (1st edition) p.79'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Ectoplasm');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Levitation', 'beyond-the-supernatural', 2, '2 small (to 2 lbs), 6 medium (3-20 lbs), large 6 +1 per 10 lbs over 20',
       'The I.S.P. line prints large objects as 6 per 10 pounds; the text and its worked example (125 lbs for 17) give 6 plus 1 per 10 pounds over 20.',
       'Beyond the Supernatural (1st edition) p.81'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Levitation');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Telekinesis', 'beyond-the-supernatural', 3, '3 small (to 2 lbs), 8 medium (3-20 lbs), large 8 +1 per 10 lbs over 20; 8 to parry', NULL,
       'Beyond the Supernatural (1st edition) p.82'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Telekinesis');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Total Recall', 'beyond-the-supernatural', 2, '2; 3 per block recalled in absolute detail',
       'The I.S.P. line prints 2 and the text 3 per block of information.',
       'Beyond the Supernatural (1st edition) p.82'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Total Recall');

-- Read the result back. This script asserts its OWN rows and nothing else.

SELECT 'five psionic schedules written' AS assertion, count(*) AS got, 5 AS want
  FROM psionic_system_costs
 WHERE system = 'beyond-the-supernatural' AND isp_note IS NOT NULL
   AND ((power_name = 'Bio-Manipulation (the evil eye)' AND isp = 10)
     OR (power_name = 'Ectoplasm' AND isp = 6)
     OR (power_name = 'Levitation' AND isp = 2)
     OR (power_name = 'Telekinesis' AND isp = 3)
     OR (power_name = 'Total Recall' AND isp = 2));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~802-beyond-the-supernatural-psionic-costs-76-83.sql');
