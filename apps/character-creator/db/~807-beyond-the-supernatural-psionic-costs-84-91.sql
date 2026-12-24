-- Beyond the Supernatural (1st edition): the I.S.P. differences of the held
-- psychic powers described on printed 84-91.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~807-beyond-the-supernatural-psionic-costs-84-91.sql
--
-- Every figure was read off a render, folios confirmed (a two-up scan: printed
-- F is cache p(floor(F/2)+1)). Diffed against production on 2026-12-23
-- (catalog-diff.mjs --remote --table psionic_powers --compare isp): all 20
-- names match and one disagrees on the number, Death Trance.
--
-- Death Trance is printed twice: 1 as a Physical power (p.78), the held price,
-- and 2 as a Sensitive power (p.85). The key is one row per power and system,
-- so isp is the minimum and isp_note carries both. Object Read (Psychometry)
-- is 6, the held price, but its text charges 4 more to glimpse the present
-- (p.89), which the held row does not say.
--
-- No row for the other 18. Seventeen are held at this book's price, Mediumship
-- under the name Mediumship/Clairsentience and Suggestion (Hypnosis) by ~805.
-- Total Recall is printed again on p.91 at the price ~806 already stores.
--
-- INSERT OR IGNORE on the (power_name, system) key. A re-run is a no-op.

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Death Trance', 'beyond-the-supernatural', 1, '1 as a Physical power; 2 as a Sensitive power', NULL,
       'Beyond the Supernatural (1st edition) p.78, p.85'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Death Trance');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Object Read (Psychometry)', 'beyond-the-supernatural', 6, '6; +4 to glimpse the present',
       'The present can be tried only after the impressions or the images roll succeeds.',
       'Beyond the Supernatural (1st edition) p.88-89'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Object Read (Psychometry)');

-- Read the result back. This script asserts its OWN rows and nothing else.

SELECT 'two psionic schedules written' AS assertion, count(*) AS got, 2 AS want
  FROM psionic_system_costs
 WHERE system = 'beyond-the-supernatural' AND isp_note IS NOT NULL
   AND ((power_name = 'Death Trance' AND isp = 1)
     OR (power_name = 'Object Read (Psychometry)' AND isp = 6));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~807-beyond-the-supernatural-psionic-costs-84-91.sql');
